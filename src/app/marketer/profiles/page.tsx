/**
 * Profiles Directory Page
 * Unified management page for Hospital and Institution profiles.
 *
 * Features:
 * - Auto-loads all profiles on mount
 * - Horizontal card carousel (same pattern as Reports pages)
 * - Filter bar: Type dropdown + Live Search + Apply + Reset
 * - Double-click card → Profile Detail Drawer (CRM-style)
 * - Edit mode inside the drawer with validation
 * - Create New Profile modal (Institution / Hospital)
 * - Create Report button → navigates to report form with profile pre-filled
 */

'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  getHospitalProfiles,
  getInstitutionProfiles,
  createHospitalProfile,
  createInstitutionProfile,
  updateHospitalProfile,
  updateInstitutionProfile,
  getReportsByProfileId,
} from '@/lib/firestore';
import { HospitalProfile, InstitutionProfile, Report } from '@/types';
import {
  Plus, Building, HeartPulse, MapPin, Search, Phone,
  FileText, ArrowLeft, ArrowRight, X, Edit2, Save,
  Mail, User, Calendar, RotateCcw, Filter, ChevronRight,
  AlertCircle, CheckCircle,
} from 'lucide-react';
import { formatDate } from '@/utils/helpers';
import { useRouter } from 'next/navigation';

// ─── Types ──────────────────────────────────────────────────────────────────

type UnifiedProfile = (HospitalProfile | InstitutionProfile) & {
  profileType: 'hospital' | 'institution';
};

type ProfileType = 'all' | 'hospital' | 'institution';

// ─── Form data shapes ────────────────────────────────────────────────────────

interface InstFormData {
  name: string; location: string; address: string; district: string; state: string;
  headName: string; headContact: string; spocName: string; spocContact: string;
  spocEmail: string; finalYearStudents: string; remarks: string;
}

interface HospFormData {
  name: string; location: string; address: string; district: string; state: string;
  beds: string; employees: string; headName: string; headContact: string;
  spocName: string; spocContact: string; spocEmail: string; remarks: string;
}

const emptyInstForm: InstFormData = {
  name: '', location: '', address: '', district: '', state: '',
  headName: '', headContact: '', spocName: '', spocContact: '',
  spocEmail: '', finalYearStudents: '', remarks: '',
};

const emptyHospForm: HospFormData = {
  name: '', location: '', address: '', district: '', state: '',
  beds: '', employees: '', headName: '', headContact: '',
  spocName: '', spocContact: '', spocEmail: '', remarks: '',
};

// ─── Validation ──────────────────────────────────────────────────────────────

function validatePhone(v: string) {
  return /^[0-9+\-\s()]{7,15}$/.test(v.trim());
}
function validateEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

// ─── Helper: build InstFormData from an InstitutionProfile ──────────────────

function instFormFromProfile(p: InstitutionProfile): InstFormData {
  return {
    name: p.name, location: p.location, address: p.address || '',
    district: p.district, state: p.state,
    headName: p.headName, headContact: p.headContact,
    spocName: p.spocName, spocContact: p.spocContact, spocEmail: p.spocEmail,
    finalYearStudents: p.finalYearStudents.toString(), remarks: p.remarks || '',
  };
}

function hospFormFromProfile(p: HospitalProfile): HospFormData {
  return {
    name: p.name, location: p.location, address: p.address || '',
    district: p.district, state: p.state,
    beds: p.beds.toString(), employees: p.employees.toString(),
    headName: p.headName, headContact: p.headContact,
    spocName: p.spocName, spocContact: p.spocContact, spocEmail: p.spocEmail,
    remarks: p.remarks || '',
  };
}

// ─── Sub-component: Form fields ──────────────────────────────────────────────

function Field({
  label, name, value, onChange, type = 'text', required = false,
  error, disabled = false, as: As = 'input',
}: {
  label: string; name: string; value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  type?: string; required?: boolean; error?: string; disabled?: boolean;
  as?: 'input' | 'textarea';
}) {
  const cls = `w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 transition ${
    error ? 'border-red-400 bg-red-50' : disabled ? 'border-slate-200 bg-slate-50 text-slate-500' : 'border-slate-300 bg-white'
  }`;
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {As === 'textarea' ? (
        <textarea name={name} value={value} onChange={onChange} rows={2} disabled={disabled} className={cls} />
      ) : (
        <input type={type} name={name} value={value} onChange={onChange} disabled={disabled} className={cls} />
      )}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function ProfilesPage() {
  const router = useRouter();

  // ── Data ──
  const [profiles, setProfiles] = useState<UnifiedProfile[]>([]);
  const [filteredProfiles, setFilteredProfiles] = useState<UnifiedProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ── Carousel ──
  const [selectedCardIndex, setSelectedCardIndex] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);

  // ── Filters (draft → applied pattern) ──
  const [draftKeyword, setDraftKeyword] = useState('');
  const [draftType, setDraftType] = useState<ProfileType>('all');
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [appliedType, setAppliedType] = useState<ProfileType>('all');

  // ── Detail Drawer ──
  const [drawerProfile, setDrawerProfile] = useState<UnifiedProfile | null>(null);
  const [drawerReports, setDrawerReports] = useState<Report[]>([]);
  const [drawerReportsLoading, setDrawerReportsLoading] = useState(false);

  // ── Edit mode (inside drawer) ──
  const [isEditing, setIsEditing] = useState(false);
  const [editInstData, setEditInstData] = useState<InstFormData>(emptyInstForm);
  const [editHospData, setEditHospData] = useState<HospFormData>(emptyHospForm);
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [editSaving, setEditSaving] = useState(false);
  const [editSuccess, setEditSuccess] = useState(false);

  // ── Create Profile Modal ──
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createType, setCreateType] = useState<'institution' | 'hospital'>('institution');
  const [createInstData, setCreateInstData] = useState<InstFormData>(emptyInstForm);
  const [createHospData, setCreateHospData] = useState<HospFormData>(emptyHospForm);
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({});
  const [createSaving, setCreateSaving] = useState(false);

  // ── Fetch ────────────────────────────────────────────────────────────────

  const fetchProfiles = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [hospitals, institutions] = await Promise.all([
        getHospitalProfiles(),
        getInstitutionProfiles(),
      ]);
      const merged: UnifiedProfile[] = [
        ...hospitals.map((h) => ({ ...h, profileType: 'hospital' as const })),
        ...institutions.map((i) => ({ ...i, profileType: 'institution' as const })),
      ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setProfiles(merged);
      setFilteredProfiles(merged);
    } catch (err: any) {
      setError(err.message || 'Failed to load profiles');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProfiles(); }, [fetchProfiles]);

  // ── Filtering ────────────────────────────────────────────────────────────

  useEffect(() => {
    const lower = appliedKeyword.trim().toLowerCase();
    const filtered = profiles.filter((p) => {
      if (appliedType !== 'all' && p.profileType !== appliedType) return false;
      if (lower) {
        const haystack = [
          p.name, p.location, p.district, p.state,
          p.headName, p.headContact, p.spocName, p.spocContact, p.spocEmail,
        ].join(' ').toLowerCase();
        if (!haystack.includes(lower)) return false;
      }
      return true;
    });
    setFilteredProfiles(filtered);
    setSelectedCardIndex(0);
  }, [appliedKeyword, appliedType, profiles]);

  // ── Carousel scroll sync ─────────────────────────────────────────────────

  useEffect(() => {
    if (selectedCardIndex >= filteredProfiles.length) setSelectedCardIndex(0);
  }, [filteredProfiles, selectedCardIndex]);

  useEffect(() => {
    cardRefs.current[selectedCardIndex]?.scrollIntoView({
      behavior: 'smooth', inline: 'center', block: 'nearest',
    });
  }, [selectedCardIndex]);

  // ── Drawer helpers ────────────────────────────────────────────────────────

  const openDrawer = async (profile: UnifiedProfile) => {
    setDrawerProfile(profile);
    setIsEditing(false);
    setEditSuccess(false);
    setEditErrors({});

    // Load linked reports
    setDrawerReportsLoading(true);
    try {
      const reports = await getReportsByProfileId(profile.id);
      setDrawerReports(reports);
    } catch {
      setDrawerReports([]);
    } finally {
      setDrawerReportsLoading(false);
    }
  };

  const closeDrawer = () => {
    setDrawerProfile(null);
    setIsEditing(false);
    setDrawerReports([]);
    setEditErrors({});
    setEditSuccess(false);
  };

  const startEdit = () => {
    if (!drawerProfile) return;
    if (drawerProfile.profileType === 'institution') {
      setEditInstData(instFormFromProfile(drawerProfile as InstitutionProfile));
    } else {
      setEditHospData(hospFormFromProfile(drawerProfile as HospitalProfile));
    }
    setEditErrors({});
    setEditSuccess(false);
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setEditErrors({});
  };

  // ── Edit validation ────────────────────────────────────────────────────────

  const validateEditInst = (d: InstFormData): Record<string, string> => {
    const e: Record<string, string> = {};
    if (!d.name.trim()) e.name = 'Name is required';
    if (!d.location.trim()) e.location = 'Location is required';
    if (!d.district.trim()) e.district = 'District is required';
    if (!d.state.trim()) e.state = 'State is required';
    if (!d.headName.trim()) e.headName = 'Head name is required';
    if (!d.headContact.trim()) e.headContact = 'Head contact is required';
    else if (!validatePhone(d.headContact)) e.headContact = 'Enter a valid phone number';
    if (!d.spocName.trim()) e.spocName = 'SPOC name is required';
    if (!d.spocContact.trim()) e.spocContact = 'SPOC contact is required';
    else if (!validatePhone(d.spocContact)) e.spocContact = 'Enter a valid phone number';
    if (!d.spocEmail.trim()) e.spocEmail = 'SPOC email is required';
    else if (!validateEmail(d.spocEmail)) e.spocEmail = 'Enter a valid email';
    if (!d.finalYearStudents.trim()) e.finalYearStudents = 'Required';
    return e;
  };

  const validateEditHosp = (d: HospFormData): Record<string, string> => {
    const e: Record<string, string> = {};
    if (!d.name.trim()) e.name = 'Name is required';
    if (!d.location.trim()) e.location = 'Location is required';
    if (!d.district.trim()) e.district = 'District is required';
    if (!d.state.trim()) e.state = 'State is required';
    if (!d.beds.trim()) e.beds = 'Number of beds is required';
    if (!d.employees.trim()) e.employees = 'Number of employees is required';
    if (!d.headName.trim()) e.headName = 'Head name is required';
    if (!d.headContact.trim()) e.headContact = 'Head contact is required';
    else if (!validatePhone(d.headContact)) e.headContact = 'Enter a valid phone number';
    if (!d.spocName.trim()) e.spocName = 'SPOC name is required';
    if (!d.spocContact.trim()) e.spocContact = 'SPOC contact is required';
    else if (!validatePhone(d.spocContact)) e.spocContact = 'Enter a valid phone number';
    if (!d.spocEmail.trim()) e.spocEmail = 'SPOC email is required';
    else if (!validateEmail(d.spocEmail)) e.spocEmail = 'Enter a valid email';
    return e;
  };

  // ── Save Edit ──────────────────────────────────────────────────────────────

  const saveEdit = async () => {
    if (!drawerProfile) return;
    let errors: Record<string, string> = {};

    if (drawerProfile.profileType === 'institution') {
      errors = validateEditInst(editInstData);
    } else {
      errors = validateEditHosp(editHospData);
    }

    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      return;
    }

    try {
      setEditSaving(true);
      if (drawerProfile.profileType === 'institution') {
        await updateInstitutionProfile(drawerProfile.id, {
          ...editInstData,
          finalYearStudents: parseInt(editInstData.finalYearStudents) || 0,
        });
      } else {
        await updateHospitalProfile(drawerProfile.id, {
          ...editHospData,
          beds: parseInt(editHospData.beds) || 0,
          employees: parseInt(editHospData.employees) || 0,
        });
      }
      setIsEditing(false);
      setEditSuccess(true);
      // Refresh profiles list and update drawer profile
      await fetchProfiles();
    } catch (err: any) {
      setEditErrors({ _form: err.message || 'Failed to save changes' });
    } finally {
      setEditSaving(false);
    }
  };

  // ── After profiles refresh, re-sync the drawer if open ────────────────────

  useEffect(() => {
    if (drawerProfile) {
      const updated = profiles.find(
        (p) => p.id === drawerProfile.id && p.profileType === drawerProfile.profileType
      );
      if (updated) setDrawerProfile(updated);
    }
  }, [profiles]);

  // ── Create Profile ─────────────────────────────────────────────────────────

  const validateCreateInst = (d: InstFormData) => validateEditInst(d);
  const validateCreateHosp = (d: HospFormData) => validateEditHosp(d);

  const handleCreateProfile = async () => {
    let errors: Record<string, string> = {};

    if (createType === 'institution') {
      errors = validateCreateInst(createInstData);
    } else {
      errors = validateCreateHosp(createHospData);
    }

    if (Object.keys(errors).length > 0) {
      setCreateErrors(errors);
      return;
    }

    try {
      setCreateSaving(true);
      if (createType === 'institution') {
        await createInstitutionProfile({
          ...createInstData,
          finalYearStudents: parseInt(createInstData.finalYearStudents) || 0,
        });
      } else {
        await createHospitalProfile({
          ...createHospData,
          beds: parseInt(createHospData.beds) || 0,
          employees: parseInt(createHospData.employees) || 0,
        });
      }
      setShowCreateModal(false);
      setCreateInstData(emptyInstForm);
      setCreateHospData(emptyHospForm);
      setCreateErrors({});
      await fetchProfiles();
    } catch (err: any) {
      setCreateErrors({ _form: err.message || 'Failed to create profile' });
    } finally {
      setCreateSaving(false);
    }
  };

  // ── Create Report from Profile ─────────────────────────────────────────────

  const handleCreateReport = (e: React.MouseEvent, profile: UnifiedProfile) => {
    e.stopPropagation();
    const params = new URLSearchParams({
      profileId: profile.id,
      profileType: profile.profileType,
      profileName: profile.name,
    });
    router.push(`/reports/create?${params.toString()}`);
  };

  // ── Filter bar actions ─────────────────────────────────────────────────────

  const applyFilters = () => {
    setAppliedKeyword(draftKeyword);
    setAppliedType(draftType);
  };

  const resetFilters = () => {
    setDraftKeyword('');
    setDraftType('all');
    setAppliedKeyword('');
    setAppliedType('all');
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="p-8 bg-[#f5f0e6] min-h-screen relative">

      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[#3f2d1f]">Profiles Directory</h1>
          <p className="text-[#5f4a3b] mt-1">Manage all Hospital and Institution profiles.</p>
        </div>
        <button
          onClick={() => { setShowCreateModal(true); setCreateType('institution'); setCreateErrors({}); }}
          className="flex items-center gap-2 px-5 py-2.5 bg-amber-700 text-white font-semibold rounded-lg hover:bg-amber-800 active:scale-95 transition shadow-sm whitespace-nowrap"
        >
          <Plus className="w-5 h-5" />
          Create New Profile
        </button>
      </div>

      {/* ── Error Banner ────────────────────────────────────────────────── */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      )}

      {/* ── Filter Bar ──────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 mb-6">
        <div className="flex flex-col md:flex-row gap-4 items-end">

          {/* Type Dropdown */}
          <div className="w-full md:w-52">
            <label className="block text-sm font-medium text-slate-700 mb-2">Profile Type</label>
            <select
              value={draftType}
              onChange={(e) => setDraftType(e.target.value as ProfileType)}
              className="w-full h-11 px-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200 text-sm bg-white"
            >
              <option value="all">All Profiles</option>
              <option value="hospital">Hospitals</option>
              <option value="institution">Institutions</option>
            </select>
          </div>

          {/* Search */}
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-700 mb-2">Live Search</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-3.5 flex items-center text-slate-400 pointer-events-none">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={draftKeyword}
                onChange={(e) => setDraftKeyword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                placeholder="Search by name, location, phone, email…"
                className="w-full h-11 pl-10 pr-4 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200 text-sm"
              />
            </div>
          </div>

          {/* Apply */}
          <button
            onClick={applyFilters}
            className="h-11 px-5 bg-amber-700 text-white font-semibold rounded-lg hover:bg-amber-800 transition flex items-center gap-2 whitespace-nowrap"
          >
            <Filter className="w-4 h-4" />
            Apply
          </button>

          {/* Reset */}
          <button
            onClick={resetFilters}
            className="h-11 px-5 border border-slate-300 text-slate-700 bg-white rounded-lg hover:bg-slate-50 transition flex items-center gap-2 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </div>
      </div>

      {/* ── Count + Navigation ────────────────────────────────────────── */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Showing <span className="font-semibold text-slate-800">{filteredProfiles.length}</span> of{' '}
          <span className="font-semibold text-slate-800">{profiles.length}</span> profiles
        </p>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 hidden sm:block">Double-click a card to view details</span>
          <button
            type="button"
            onClick={() => setSelectedCardIndex((p) => Math.max(p - 1, 0))}
            disabled={selectedCardIndex <= 0}
            className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSelectedCardIndex((p) => Math.min(p + 1, filteredProfiles.length - 1))}
            disabled={selectedCardIndex >= filteredProfiles.length - 1}
            className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── Cards ──────────────────────────────────────────────────────── */}
      {loading ? (
        <div className="flex justify-center py-24">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-amber-700" />
        </div>
      ) : filteredProfiles.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center">
          <Building className="mx-auto mb-4 h-12 w-12 text-slate-300" />
          <p className="text-lg font-semibold text-slate-600">No profiles found</p>
          <p className="mt-2 text-sm text-slate-400">
            {profiles.length === 0
              ? 'Create your first profile using the button above.'
              : 'Try a different filter or reset the search.'}
          </p>
          {profiles.length === 0 && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-amber-700 text-white rounded-lg text-sm font-semibold hover:bg-amber-800 transition"
            >
              <Plus className="w-4 h-4" /> Create Profile
            </button>
          )}
        </div>
      ) : (
        <div
          ref={scrollContainerRef}
          className="flex snap-x snap-mandatory overflow-x-auto pb-6 gap-4"
          style={{ scrollbarWidth: 'none' }}
        >
          {filteredProfiles.map((profile, index) => {
            const isActive = index === selectedCardIndex;
            const isHospital = profile.profileType === 'hospital';

            return (
              <div
                key={profile.id}
                ref={(el) => { cardRefs.current[index] = el; }}
                onClick={() => setSelectedCardIndex(index)}
                onDoubleClick={() => openDrawer(profile)}
                className={`min-w-[300px] sm:min-w-[340px] shrink-0 snap-center rounded-3xl border p-6 shadow-sm transition-all duration-300 cursor-pointer flex flex-col select-none ${
                  isActive
                    ? 'scale-[1.03] border-amber-300 bg-white shadow-xl'
                    : 'border-slate-200 bg-white hover:-translate-y-1 hover:shadow-lg'
                }`}
              >
                {/* Type badge + name */}
                <div className="mb-5">
                  <div className="flex items-center gap-2 mb-3">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest px-2.5 py-1 rounded-full ${
                      isHospital ? 'bg-rose-50 text-rose-700' : 'bg-blue-50 text-blue-700'
                    }`}>
                      {isHospital ? <HeartPulse className="w-3.5 h-3.5" /> : <Building className="w-3.5 h-3.5" />}
                      {isHospital ? 'Hospital' : 'Institution'}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 leading-tight line-clamp-2">{profile.name}</h3>
                  <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                    <span className="truncate">{profile.location}, {profile.district}</span>
                  </p>
                </div>

                {/* Info rows */}
                <div className="space-y-3 text-sm flex-grow">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-slate-400 mb-1">Head Contact</p>
                    <p className="font-semibold text-slate-800">{profile.headName}</p>
                    <p className="text-slate-500 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3" /> {profile.headContact}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-widest text-slate-400 mb-1">SPOC</p>
                    <p className="font-semibold text-slate-800">{profile.spocName}</p>
                    <p className="text-slate-500 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3" /> {profile.spocContact}
                    </p>
                  </div>
                </div>

                {/* Footer */}
                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                  <span>Created {formatDate(profile.createdAt)}</span>
                  {isHospital
                    ? <span>{(profile as HospitalProfile).beds} beds</span>
                    : <span>{(profile as InstitutionProfile).finalYearStudents} final-yr students</span>
                  }
                </div>


              </div>
            );
          })}
        </div>
      )}

      {/* ── Profile Detail Drawer ─────────────────────────────────────── */}
      {drawerProfile && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
            onClick={closeDrawer}
          />
          {/* Panel */}
          <div className="fixed inset-y-0 right-0 w-full max-w-xl bg-white shadow-2xl z-50 flex flex-col overflow-hidden">
            {/* Drawer header */}
            <div className={`px-6 py-5 flex items-start justify-between gap-4 border-b ${
              drawerProfile.profileType === 'hospital'
                ? 'bg-rose-50 border-rose-100'
                : 'bg-blue-50 border-blue-100'
            }`}>
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  {drawerProfile.profileType === 'hospital'
                    ? <HeartPulse className="w-5 h-5 text-rose-600 flex-shrink-0" />
                    : <Building className="w-5 h-5 text-blue-600 flex-shrink-0" />
                  }
                  <span className={`text-xs font-bold uppercase tracking-widest ${
                    drawerProfile.profileType === 'hospital' ? 'text-rose-600' : 'text-blue-600'
                  }`}>
                    {drawerProfile.profileType === 'hospital' ? 'Hospital' : 'Institution'} Profile
                  </span>
                </div>
                <h2 className="text-xl font-bold text-slate-900 leading-tight">{drawerProfile.name}</h2>
                <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                  <MapPin className="w-3.5 h-3.5" />{drawerProfile.location}, {drawerProfile.district}, {drawerProfile.state}
                </p>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                {!isEditing && (
                  <button
                    onClick={startEdit}
                    className="p-2 rounded-lg text-slate-500 hover:bg-white hover:text-amber-700 transition"
                    title="Edit Profile"
                  >
                    <Edit2 className="w-5 h-5" />
                  </button>
                )}
                <button
                  onClick={closeDrawer}
                  className="p-2 rounded-lg text-slate-500 hover:bg-white hover:text-red-600 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Drawer body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">

              {/* Edit success banner */}
              {editSuccess && !isEditing && (
                <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-green-700 text-sm">
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />
                  Profile updated successfully.
                </div>
              )}

              {/* ─ VIEW MODE ─ */}
              {!isEditing && (
                <>
                  {/* Metadata row */}
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="bg-slate-50 rounded-xl p-3">
                      <p className="text-xs text-slate-400 uppercase tracking-widest mb-0.5">Created</p>
                      <p className="font-semibold text-slate-800">{formatDate(drawerProfile.createdAt)}</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3">
                      <p className="text-xs text-slate-400 uppercase tracking-widest mb-0.5">Last Updated</p>
                      <p className="font-semibold text-slate-800">{formatDate(drawerProfile.updatedAt)}</p>
                    </div>
                  </div>

                  {/* Contact section */}
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Contact Information</h3>
                    <div className="space-y-3">
                      <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl">
                        <User className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs text-slate-400">Head of {drawerProfile.profileType === 'hospital' ? 'Hospital' : 'Institution'}</p>
                          <p className="font-semibold text-slate-800">{drawerProfile.headName}</p>
                          <p className="text-slate-600 text-sm flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3" />{drawerProfile.headContact}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl">
                        <User className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs text-slate-400">SPOC (Single Point of Contact)</p>
                          <p className="font-semibold text-slate-800">{drawerProfile.spocName}</p>
                          <p className="text-slate-600 text-sm flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3" />{drawerProfile.spocContact}
                          </p>
                          <p className="text-slate-600 text-sm flex items-center gap-1 mt-0.5">
                            <Mail className="w-3 h-3" /><span className="truncate">{drawerProfile.spocEmail}</span>
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Address section */}
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Address</h3>
                    <div className="bg-slate-50 rounded-xl p-4 space-y-1 text-sm text-slate-700">
                      {drawerProfile.address && <p>{drawerProfile.address}</p>}
                      <p>{drawerProfile.location}, {drawerProfile.district}</p>
                      <p>{drawerProfile.state}</p>
                    </div>
                  </div>

                  {/* Type-specific stats */}
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">
                      {drawerProfile.profileType === 'hospital' ? 'Hospital Details' : 'Institution Details'}
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      {drawerProfile.profileType === 'hospital' ? (
                        <>
                          <div className="bg-rose-50 rounded-xl p-3 text-center">
                            <p className="text-xs text-rose-400 uppercase tracking-widest mb-1">Beds</p>
                            <p className="text-2xl font-bold text-rose-700">{(drawerProfile as HospitalProfile).beds}</p>
                          </div>
                          <div className="bg-rose-50 rounded-xl p-3 text-center">
                            <p className="text-xs text-rose-400 uppercase tracking-widest mb-1">Employees</p>
                            <p className="text-2xl font-bold text-rose-700">{(drawerProfile as HospitalProfile).employees}</p>
                          </div>
                        </>
                      ) : (
                        <div className="bg-blue-50 rounded-xl p-3 text-center col-span-2">
                          <p className="text-xs text-blue-400 uppercase tracking-widest mb-1">Final Year Students</p>
                          <p className="text-2xl font-bold text-blue-700">{(drawerProfile as InstitutionProfile).finalYearStudents}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Remarks */}
                  {drawerProfile.remarks && (
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Remarks</h3>
                      <p className="text-sm text-slate-600 bg-slate-50 rounded-xl p-4">{drawerProfile.remarks}</p>
                    </div>
                  )}

                  {/* Linked Reports */}
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">
                      Linked Reports ({drawerReportsLoading ? '…' : drawerReports.length})
                    </h3>
                    {drawerReportsLoading ? (
                      <div className="flex justify-center py-4">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-amber-700" />
                      </div>
                    ) : drawerReports.length === 0 ? (
                      <p className="text-sm text-slate-400 bg-slate-50 rounded-xl p-4 text-center">No reports linked to this profile yet.</p>
                    ) : (
                      <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                        {drawerReports.map((r) => (
                          <div
                            key={r.id}
                            onClick={() => router.push(`/reports/${r.id}?from=/marketer/profiles`)}
                            className="flex items-center justify-between bg-slate-50 rounded-xl px-4 py-3 text-sm cursor-pointer hover:bg-slate-100 transition group border border-transparent hover:border-slate-200"
                          >
                            <div>
                              <p className="font-medium text-slate-800 truncate max-w-[220px] group-hover:text-amber-700 transition-colors">{r.activity}</p>
                              <p className="text-xs text-slate-400 mt-0.5">{formatDate(r.reportDate)} · {r.marketerName}</p>
                            </div>
                            <div className="flex items-center gap-1 text-slate-400 group-hover:text-amber-700 transition-colors">
                              <span className="text-xs font-semibold opacity-0 group-hover:opacity-100 transition-opacity">View Report</span>
                              <ChevronRight className="w-4 h-4 flex-shrink-0" />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* ─ EDIT MODE ─ */}
              {isEditing && (
                <div className="space-y-5">
                  {editErrors._form && (
                    <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-700 text-sm">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      {editErrors._form}
                    </div>
                  )}

                  <h3 className="text-sm font-bold text-slate-700">Edit Profile Information</h3>

                  {drawerProfile.profileType === 'institution' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Field label="Institution Name" name="name" required value={editInstData.name} onChange={(e) => setEditInstData({ ...editInstData, name: e.target.value })} error={editErrors.name} />
                      <Field label="Location" name="location" required value={editInstData.location} onChange={(e) => setEditInstData({ ...editInstData, location: e.target.value })} error={editErrors.location} />
                      <Field label="District" name="district" required value={editInstData.district} onChange={(e) => setEditInstData({ ...editInstData, district: e.target.value })} error={editErrors.district} />
                      <Field label="State" name="state" required value={editInstData.state} onChange={(e) => setEditInstData({ ...editInstData, state: e.target.value })} error={editErrors.state} />
                      <div className="sm:col-span-2">
                        <Field label="Full Address" name="address" value={editInstData.address} onChange={(e) => setEditInstData({ ...editInstData, address: e.target.value })} error={editErrors.address} />
                      </div>
                      <Field label="Head of Institution" name="headName" required value={editInstData.headName} onChange={(e) => setEditInstData({ ...editInstData, headName: e.target.value })} error={editErrors.headName} />
                      <Field label="Head Contact" name="headContact" required value={editInstData.headContact} onChange={(e) => setEditInstData({ ...editInstData, headContact: e.target.value })} error={editErrors.headContact} />
                      <Field label="SPOC Name" name="spocName" required value={editInstData.spocName} onChange={(e) => setEditInstData({ ...editInstData, spocName: e.target.value })} error={editErrors.spocName} />
                      <Field label="SPOC Contact" name="spocContact" required value={editInstData.spocContact} onChange={(e) => setEditInstData({ ...editInstData, spocContact: e.target.value })} error={editErrors.spocContact} />
                      <Field label="SPOC Email" name="spocEmail" type="email" required value={editInstData.spocEmail} onChange={(e) => setEditInstData({ ...editInstData, spocEmail: e.target.value })} error={editErrors.spocEmail} />
                      <Field label="Final Year Students" name="finalYearStudents" type="number" required value={editInstData.finalYearStudents} onChange={(e) => setEditInstData({ ...editInstData, finalYearStudents: e.target.value })} error={editErrors.finalYearStudents} />
                      <div className="sm:col-span-2">
                        <Field label="Remarks" name="remarks" value={editInstData.remarks} onChange={(e) => setEditInstData({ ...editInstData, remarks: e.target.value })} error={editErrors.remarks} as="textarea" />
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Field label="Hospital Name" name="name" required value={editHospData.name} onChange={(e) => setEditHospData({ ...editHospData, name: e.target.value })} error={editErrors.name} />
                      <Field label="Location" name="location" required value={editHospData.location} onChange={(e) => setEditHospData({ ...editHospData, location: e.target.value })} error={editErrors.location} />
                      <Field label="District" name="district" required value={editHospData.district} onChange={(e) => setEditHospData({ ...editHospData, district: e.target.value })} error={editErrors.district} />
                      <Field label="State" name="state" required value={editHospData.state} onChange={(e) => setEditHospData({ ...editHospData, state: e.target.value })} error={editErrors.state} />
                      <div className="sm:col-span-2">
                        <Field label="Full Address" name="address" value={editHospData.address} onChange={(e) => setEditHospData({ ...editHospData, address: e.target.value })} error={editErrors.address} />
                      </div>
                      <Field label="Number of Beds" name="beds" type="number" required value={editHospData.beds} onChange={(e) => setEditHospData({ ...editHospData, beds: e.target.value })} error={editErrors.beds} />
                      <Field label="Number of Employees" name="employees" type="number" required value={editHospData.employees} onChange={(e) => setEditHospData({ ...editHospData, employees: e.target.value })} error={editErrors.employees} />
                      <Field label="Head of Hospital" name="headName" required value={editHospData.headName} onChange={(e) => setEditHospData({ ...editHospData, headName: e.target.value })} error={editErrors.headName} />
                      <Field label="Head Contact" name="headContact" required value={editHospData.headContact} onChange={(e) => setEditHospData({ ...editHospData, headContact: e.target.value })} error={editErrors.headContact} />
                      <Field label="SPOC Name" name="spocName" required value={editHospData.spocName} onChange={(e) => setEditHospData({ ...editHospData, spocName: e.target.value })} error={editErrors.spocName} />
                      <Field label="SPOC Contact" name="spocContact" required value={editHospData.spocContact} onChange={(e) => setEditHospData({ ...editHospData, spocContact: e.target.value })} error={editErrors.spocContact} />
                      <Field label="SPOC Email" name="spocEmail" type="email" required value={editHospData.spocEmail} onChange={(e) => setEditHospData({ ...editHospData, spocEmail: e.target.value })} error={editErrors.spocEmail} />
                      <div className="sm:col-span-2">
                        <Field label="Remarks" name="remarks" value={editHospData.remarks} onChange={(e) => setEditHospData({ ...editHospData, remarks: e.target.value })} error={editErrors.remarks} as="textarea" />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Drawer footer */}
            {isEditing && (
              <div className="px-6 py-4 border-t border-slate-200 bg-white flex gap-3 justify-between">
                <button
                  onClick={cancelEdit}
                  className="flex-1 py-2.5 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 font-medium transition text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={saveEdit}
                  disabled={editSaving}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-amber-700 text-white rounded-lg hover:bg-amber-800 font-semibold transition disabled:opacity-50 text-sm"
                >
                  {editSaving ? (
                    <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Saving…</>
                  ) : (
                    <><Save className="w-4 h-4" /> Save Changes</>
                  )}
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* ── Create New Profile Modal ──────────────────────────────────── */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">

            {/* Modal header */}
            <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Create New Profile</h2>
                <p className="text-sm text-slate-500 mt-0.5">Fill in the profile details below.</p>
              </div>
              <button onClick={() => setShowCreateModal(false)} className="p-2 text-slate-400 hover:text-red-500 transition rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Profile type selector */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">
                  Profile Type <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => { setCreateType('institution'); setCreateErrors({}); }}
                    className={`flex-1 flex items-center gap-2 justify-center py-3 rounded-xl border-2 font-semibold text-sm transition ${
                      createType === 'institution'
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <Building className="w-4 h-4" /> Institution
                  </button>
                  <button
                    type="button"
                    onClick={() => { setCreateType('hospital'); setCreateErrors({}); }}
                    className={`flex-1 flex items-center gap-2 justify-center py-3 rounded-xl border-2 font-semibold text-sm transition ${
                      createType === 'hospital'
                        ? 'border-rose-500 bg-rose-50 text-rose-700'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <HeartPulse className="w-4 h-4" /> Hospital
                  </button>
                </div>
              </div>

              {createErrors._form && (
                <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-700 text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" /> {createErrors._form}
                </div>
              )}

              {/* Institution fields */}
              {createType === 'institution' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Institution Name" name="name" required value={createInstData.name} onChange={(e) => setCreateInstData({ ...createInstData, name: e.target.value })} error={createErrors.name} />
                  <Field label="Location" name="location" required value={createInstData.location} onChange={(e) => setCreateInstData({ ...createInstData, location: e.target.value })} error={createErrors.location} />
                  <Field label="District" name="district" required value={createInstData.district} onChange={(e) => setCreateInstData({ ...createInstData, district: e.target.value })} error={createErrors.district} />
                  <Field label="State" name="state" required value={createInstData.state} onChange={(e) => setCreateInstData({ ...createInstData, state: e.target.value })} error={createErrors.state} />
                  <div className="sm:col-span-2">
                    <Field label="Full Address" name="address" value={createInstData.address} onChange={(e) => setCreateInstData({ ...createInstData, address: e.target.value })} />
                  </div>
                  <Field label="Final Year Students" name="finalYearStudents" type="number" required value={createInstData.finalYearStudents} onChange={(e) => setCreateInstData({ ...createInstData, finalYearStudents: e.target.value })} error={createErrors.finalYearStudents} />
                  <Field label="Head of Institution" name="headName" required value={createInstData.headName} onChange={(e) => setCreateInstData({ ...createInstData, headName: e.target.value })} error={createErrors.headName} />
                  <Field label="Head Contact" name="headContact" required value={createInstData.headContact} onChange={(e) => setCreateInstData({ ...createInstData, headContact: e.target.value })} error={createErrors.headContact} />
                  <Field label="SPOC Name" name="spocName" required value={createInstData.spocName} onChange={(e) => setCreateInstData({ ...createInstData, spocName: e.target.value })} error={createErrors.spocName} />
                  <Field label="SPOC Contact" name="spocContact" required value={createInstData.spocContact} onChange={(e) => setCreateInstData({ ...createInstData, spocContact: e.target.value })} error={createErrors.spocContact} />
                  <Field label="SPOC Email" name="spocEmail" type="email" required value={createInstData.spocEmail} onChange={(e) => setCreateInstData({ ...createInstData, spocEmail: e.target.value })} error={createErrors.spocEmail} />
                  <div className="sm:col-span-2">
                    <Field label="Remarks" name="remarks" value={createInstData.remarks} onChange={(e) => setCreateInstData({ ...createInstData, remarks: e.target.value })} as="textarea" />
                  </div>
                </div>
              )}

              {/* Hospital fields */}
              {createType === 'hospital' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Hospital Name" name="name" required value={createHospData.name} onChange={(e) => setCreateHospData({ ...createHospData, name: e.target.value })} error={createErrors.name} />
                  <Field label="Location" name="location" required value={createHospData.location} onChange={(e) => setCreateHospData({ ...createHospData, location: e.target.value })} error={createErrors.location} />
                  <Field label="District" name="district" required value={createHospData.district} onChange={(e) => setCreateHospData({ ...createHospData, district: e.target.value })} error={createErrors.district} />
                  <Field label="State" name="state" required value={createHospData.state} onChange={(e) => setCreateHospData({ ...createHospData, state: e.target.value })} error={createErrors.state} />
                  <div className="sm:col-span-2">
                    <Field label="Full Address" name="address" value={createHospData.address} onChange={(e) => setCreateHospData({ ...createHospData, address: e.target.value })} />
                  </div>
                  <Field label="Number of Beds" name="beds" type="number" required value={createHospData.beds} onChange={(e) => setCreateHospData({ ...createHospData, beds: e.target.value })} error={createErrors.beds} />
                  <Field label="Number of Employees" name="employees" type="number" required value={createHospData.employees} onChange={(e) => setCreateHospData({ ...createHospData, employees: e.target.value })} error={createErrors.employees} />
                  <Field label="Head of Hospital" name="headName" required value={createHospData.headName} onChange={(e) => setCreateHospData({ ...createHospData, headName: e.target.value })} error={createErrors.headName} />
                  <Field label="Head Contact" name="headContact" required value={createHospData.headContact} onChange={(e) => setCreateHospData({ ...createHospData, headContact: e.target.value })} error={createErrors.headContact} />
                  <Field label="SPOC Name" name="spocName" required value={createHospData.spocName} onChange={(e) => setCreateHospData({ ...createHospData, spocName: e.target.value })} error={createErrors.spocName} />
                  <Field label="SPOC Contact" name="spocContact" required value={createHospData.spocContact} onChange={(e) => setCreateHospData({ ...createHospData, spocContact: e.target.value })} error={createErrors.spocContact} />
                  <Field label="SPOC Email" name="spocEmail" type="email" required value={createHospData.spocEmail} onChange={(e) => setCreateHospData({ ...createHospData, spocEmail: e.target.value })} error={createErrors.spocEmail} />
                  <div className="sm:col-span-2">
                    <Field label="Remarks" name="remarks" value={createHospData.remarks} onChange={(e) => setCreateHospData({ ...createHospData, remarks: e.target.value })} as="textarea" />
                  </div>
                </div>
              )}
            </div>

            {/* Modal footer */}
            <div className="px-6 py-4 border-t border-slate-200 flex gap-3">
              <button
                onClick={() => { setShowCreateModal(false); setCreateErrors({}); }}
                className="flex-1 py-2.5 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 font-medium transition text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateProfile}
                disabled={createSaving}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-amber-700 text-white rounded-lg hover:bg-amber-800 font-semibold transition disabled:opacity-50 text-sm"
              >
                {createSaving ? (
                  <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Saving…</>
                ) : (
                  <><Plus className="w-4 h-4" /> Create Profile</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
