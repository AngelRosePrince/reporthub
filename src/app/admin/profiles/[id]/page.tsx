/**
 * Admin Profile Details & Editing Page
 */

'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  getHospitalProfileById,
  getInstitutionProfileById,
  updateHospitalProfile,
  updateInstitutionProfile,
  getReportsByProfileId,
} from '@/lib/firestore';
import { HospitalProfile, InstitutionProfile, Report } from '@/types';
import { formatDate, formatDateTime } from '@/utils/helpers';
import {
  ArrowLeft,
  Building,
  HeartPulse,
  MapPin,
  Phone,
  Mail,
  User,
  Calendar,
  Edit2,
  Save,
  X,
  CheckCircle,
  FileText,
  ChevronRight,
  AlertCircle,
} from 'lucide-react';
import Link from 'next/link';

type UnifiedProfile = (HospitalProfile | InstitutionProfile) & {
  profileType: 'hospital' | 'institution';
  status?: 'active' | 'inactive';
};

interface InstFormData {
  name: string; location: string; address: string; district: string; state: string;
  headName: string; headContact: string; spocName: string; spocContact: string;
  spocEmail: string; finalYearStudents: string; remarks: string;
  status: 'active' | 'inactive';
}

interface HospFormData {
  name: string; location: string; address: string; district: string; state: string;
  beds: string; employees: string; headName: string; headContact: string;
  spocName: string; spocContact: string; spocEmail: string; remarks: string;
  status: 'active' | 'inactive';
}

const emptyInstForm: InstFormData = {
  name: '', location: '', address: '', district: '', state: '',
  headName: '', headContact: '', spocName: '', spocContact: '',
  spocEmail: '', finalYearStudents: '', remarks: '', status: 'active',
};

const emptyHospForm: HospFormData = {
  name: '', location: '', address: '', district: '', state: '',
  beds: '', employees: '', headName: '', headContact: '',
  spocName: '', spocContact: '', spocEmail: '', remarks: '', status: 'active',
};

function validatePhone(v: string) {
  return /^[0-9+\-\s()]{7,15}$/.test(v.trim());
}

function validateEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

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
    error ? 'border-red-400 bg-red-50' : disabled ? 'border-slate-200 bg-slate-50 text-slate-500' : 'border-[#d6b88c] bg-white'
  }`;
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {As === 'textarea' ? (
        <textarea name={name} value={value} onChange={onChange} rows={3} disabled={disabled} className={cls} />
      ) : (
        <input type={type} name={name} value={value} onChange={onChange} disabled={disabled} className={cls} />
      )}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
}

function ProfileDetailsContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();

  const id = params.id as string;
  const type = searchParams.get('type') as 'hospital' | 'institution';

  const [profile, setProfile] = useState<UnifiedProfile | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit Mode
  const [isEditing, setIsEditing] = useState(false);
  const [editInstData, setEditInstData] = useState<InstFormData>(emptyInstForm);
  const [editHospData, setEditHospData] = useState<HospFormData>(emptyHospForm);
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchProfileAndReports = async () => {
    try {
      setLoading(true);
      setError(null);

      let data: any = null;
      if (type === 'hospital') {
        data = await getHospitalProfileById(id);
      } else if (type === 'institution') {
        data = await getInstitutionProfileById(id);
      } else {
        throw new Error('Invalid profile type');
      }

      if (!data) {
        throw new Error('Profile not found');
      }

      const unified: UnifiedProfile = {
        ...data,
        profileType: type,
        status: data.status || 'active',
      };

      setProfile(unified);

      // Fetch linked reports
      setReportsLoading(true);
      const linkedReports = await getReportsByProfileId(id);
      setReports(linkedReports);
    } catch (err: any) {
      setError(err.message || 'Failed to load profile details');
    } finally {
      setLoading(false);
      setReportsLoading(false);
    }
  };

  useEffect(() => {
    if (id && type) {
      fetchProfileAndReports();
    }
  }, [id, type]);

  const handleStartEdit = () => {
    if (!profile) return;
    setSuccessMsg(null);
    setEditErrors({});

    if (profile.profileType === 'institution') {
      const p = profile as InstitutionProfile & { status?: 'active' | 'inactive' };
      setEditInstData({
        name: p.name, location: p.location, address: p.address || '',
        district: p.district, state: p.state,
        headName: p.headName, headContact: p.headContact,
        spocName: p.spocName, spocContact: p.spocContact, spocEmail: p.spocEmail,
        finalYearStudents: p.finalYearStudents.toString(), remarks: p.remarks || '',
        status: p.status || 'active',
      });
    } else {
      const p = profile as HospitalProfile & { status?: 'active' | 'inactive' };
      setEditHospData({
        name: p.name, location: p.location, address: p.address || '',
        district: p.district, state: p.state,
        beds: p.beds.toString(), employees: p.employees.toString(),
        headName: p.headName, headContact: p.headContact,
        spocName: p.spocName, spocContact: p.spocContact, spocEmail: p.spocEmail,
        remarks: p.remarks || '', status: p.status || 'active',
      });
    }

    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditErrors({});
  };

  const handleSaveEdit = async () => {
    if (!profile) return;
    const errors: Record<string, string> = {};

    if (profile.profileType === 'institution') {
      const d = editInstData;
      if (!d.name.trim()) errors.name = 'Name is required';
      if (!d.location.trim()) errors.location = 'Location is required';
      if (!d.district.trim()) errors.district = 'District is required';
      if (!d.state.trim()) errors.state = 'State is required';
      if (!d.headName.trim()) errors.headName = 'Head name is required';
      if (!d.headContact.trim()) errors.headContact = 'Head contact is required';
      else if (!validatePhone(d.headContact)) errors.headContact = 'Enter a valid phone number';
      if (!d.spocName.trim()) errors.spocName = 'SPOC name is required';
      if (!d.spocContact.trim()) errors.spocContact = 'SPOC contact is required';
      else if (!validatePhone(d.spocContact)) errors.spocContact = 'Enter a valid phone number';
      if (!d.spocEmail.trim()) errors.spocEmail = 'SPOC email is required';
      else if (!validateEmail(d.spocEmail)) errors.spocEmail = 'Enter a valid email';
      if (!d.finalYearStudents.trim()) errors.finalYearStudents = 'Required';

      if (Object.keys(errors).length > 0) {
        setEditErrors(errors);
        return;
      }

      try {
        setSaving(true);
        await updateInstitutionProfile(profile.id, {
          ...d,
          finalYearStudents: parseInt(d.finalYearStudents) || 0,
        });
        setIsEditing(false);
        setSuccessMsg('Institution profile updated successfully.');
        fetchProfileAndReports();
      } catch (err: any) {
        setEditErrors({ _form: err.message || 'Failed to save changes' });
      } finally {
        setSaving(false);
      }
    } else {
      const d = editHospData;
      if (!d.name.trim()) errors.name = 'Name is required';
      if (!d.location.trim()) errors.location = 'Location is required';
      if (!d.district.trim()) errors.district = 'District is required';
      if (!d.state.trim()) errors.state = 'State is required';
      if (!d.beds.trim()) errors.beds = 'Number of beds is required';
      if (!d.employees.trim()) errors.employees = 'Number of employees is required';
      if (!d.headName.trim()) errors.headName = 'Head name is required';
      if (!d.headContact.trim()) errors.headContact = 'Head contact is required';
      else if (!validatePhone(d.headContact)) errors.headContact = 'Enter a valid phone number';
      if (!d.spocName.trim()) errors.spocName = 'SPOC name is required';
      if (!d.spocContact.trim()) errors.spocContact = 'SPOC contact is required';
      else if (!validatePhone(d.spocContact)) errors.spocContact = 'Enter a valid phone number';
      if (!d.spocEmail.trim()) errors.spocEmail = 'SPOC email is required';
      else if (!validateEmail(d.spocEmail)) errors.spocEmail = 'Enter a valid email';

      if (Object.keys(errors).length > 0) {
        setEditErrors(errors);
        return;
      }

      try {
        setSaving(true);
        await updateHospitalProfile(profile.id, {
          ...d,
          beds: parseInt(d.beds) || 0,
          employees: parseInt(d.employees) || 0,
        });
        setIsEditing(false);
        setSuccessMsg('Hospital profile updated successfully.');
        fetchProfileAndReports();
      } catch (err: any) {
        setEditErrors({ _form: err.message || 'Failed to save changes' });
      } finally {
        setSaving(false);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-[#f5f0e6]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-700" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="p-8 bg-[#f5f0e6] min-h-screen">
        <Link
          href="/admin/profiles"
          className="flex items-center gap-2 text-[#6f4e37] hover:text-[#3f2d1f] mb-6 font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Profiles
        </Link>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700 font-medium">Error: {error || 'Profile not found'}</p>
        </div>
      </div>
    );
  }

  const isHospital = profile.profileType === 'hospital';

  return (
    <div className="p-8 bg-[#f5f0e6] min-h-screen">
      {/* Navigation and Actions Header */}
      <div className="flex items-center justify-between mb-8">
        <Link
          href="/admin/profiles"
          className="flex items-center gap-2 text-[#6f4e37] hover:text-[#3f2d1f] font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Profiles
        </Link>

        {!isEditing && (
          <button
            onClick={handleStartEdit}
            className="flex items-center gap-2 px-5 py-2.5 bg-amber-700 text-white font-semibold rounded-lg hover:bg-amber-800 transition active:scale-95 shadow-sm"
          >
            <Edit2 className="w-4 h-4" />
            Edit Profile
          </button>
        )}
      </div>

      {successMsg && (
        <div className="mb-6 flex items-center gap-2 bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-green-700 text-sm">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          {successMsg}
        </div>
      )}

      {/* Main Profile Info Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Cols: Details form or View */}
        <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-slate-200 p-8">
          
          <div className="flex items-center justify-between border-b border-slate-100 pb-6 mb-6">
            <div className="flex items-center gap-3">
              {isHospital ? (
                <HeartPulse className="w-8 h-8 text-rose-600" />
              ) : (
                <Building className="w-8 h-8 text-blue-600" />
              )}
              <div>
                <h2 className="text-2xl font-bold text-slate-900">{profile.name}</h2>
                <p className="text-sm text-slate-500 font-medium capitalize mt-0.5">
                  {profile.profileType} Profile
                </p>
              </div>
            </div>

            <div className="text-right">
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                (profile.status || 'active') === 'active'
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : 'bg-slate-100 text-slate-600 border border-slate-200'
              }`}>
                {profile.status || 'active'}
              </span>
            </div>
          </div>

          {!isEditing ? (
            /* VIEW MODE */
            <div className="space-y-8">
              
              {/* Profile Details Grid */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">
                  Profile Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <p className="text-xs text-slate-400 font-semibold uppercase">Profile Name</p>
                    <p className="text-slate-800 font-semibold mt-1">{profile.name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 font-semibold uppercase">District & State</p>
                    <p className="text-slate-800 font-semibold mt-1">
                      {profile.district}, {profile.state}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-slate-400 font-semibold uppercase">Full Address</p>
                    <p className="text-slate-800 mt-1">{profile.address || 'No address provided'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 font-semibold uppercase">Location / Area</p>
                    <p className="text-slate-800 font-semibold mt-1">{profile.location}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 font-semibold uppercase">
                      {isHospital ? 'Beds / Employees' : 'Final Year Students'}
                    </p>
                    <p className="text-slate-800 font-semibold mt-1">
                      {isHospital
                        ? `${(profile as HospitalProfile).beds} beds, ${(profile as HospitalProfile).employees} employees`
                        : `${(profile as InstitutionProfile).finalYearStudents} students`}
                    </p>
                  </div>
                </div>
              </div>

              <hr className="border-slate-100" />

              {/* Contacts Grid */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">
                  Key Contact Details
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  
                  {/* Head Person */}
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                    <p className="text-xs font-bold uppercase text-slate-500 mb-2">
                      Head of {isHospital ? 'Hospital' : 'Institute'}
                    </p>
                    <div className="space-y-2">
                      <p className="font-semibold text-slate-800 flex items-center gap-2">
                        <User className="w-4 h-4 text-slate-400" />
                        {profile.headName}
                      </p>
                      <p className="text-slate-600 text-sm flex items-center gap-2">
                        <Phone className="w-4 h-4 text-slate-400" />
                        {profile.headContact}
                      </p>
                    </div>
                  </div>

                  {/* SPOC Contact */}
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                    <p className="text-xs font-bold uppercase text-slate-500 mb-2">
                      Contact Person (SPOC)
                    </p>
                    <div className="space-y-2">
                      <p className="font-semibold text-slate-800 flex items-center gap-2">
                        <User className="w-4 h-4 text-slate-400" />
                        {profile.spocName}
                      </p>
                      <p className="text-slate-600 text-sm flex items-center gap-2">
                        <Phone className="w-4 h-4 text-slate-400" />
                        {profile.spocContact}
                      </p>
                      <p className="text-slate-600 text-sm flex items-center gap-2 truncate">
                        <Mail className="w-4 h-4 text-slate-400" />
                        {profile.spocEmail}
                      </p>
                    </div>
                  </div>

                </div>
              </div>

              {profile.remarks && (
                <>
                  <hr className="border-slate-100" />
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Remarks
                    </h3>
                    <p className="text-sm text-slate-600 bg-slate-50 rounded-2xl p-4 border border-slate-100">
                      {profile.remarks}
                    </p>
                  </div>
                </>
              )}

              <hr className="border-slate-100" />

              {/* History timestamps */}
              <div className="grid grid-cols-2 gap-4 text-xs text-slate-400">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  <span>Created: {formatDateTime(profile.createdAt)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  <span>Last Updated: {formatDateTime(profile.updatedAt)}</span>
                </div>
              </div>

            </div>
          ) : (
            /* EDIT MODE */
            <div className="space-y-6">
              {editErrors._form && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-700 text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {editErrors._form}
                </div>
              )}

              <div className="mb-4">
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
                  Profile Status
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      value="active"
                      checked={
                        isHospital
                          ? editHospData.status === 'active'
                          : editInstData.status === 'active'
                      }
                      onChange={(e) => {
                        if (isHospital) setEditHospData({ ...editHospData, status: 'active' });
                        else setEditInstData({ ...editInstData, status: 'active' });
                      }}
                      className="accent-amber-700"
                    />
                    Active
                  </label>
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      value="inactive"
                      checked={
                        isHospital
                          ? editHospData.status === 'inactive'
                          : editInstData.status === 'inactive'
                      }
                      onChange={(e) => {
                        if (isHospital) setEditHospData({ ...editHospData, status: 'inactive' });
                        else setEditInstData({ ...editInstData, status: 'inactive' });
                      }}
                      className="accent-amber-700"
                    />
                    Inactive
                  </label>
                </div>
              </div>

              {isHospital ? (
                /* Hospital Fields Form */
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Hospital Name" name="name" required value={editHospData.name} onChange={(e) => setEditHospData({ ...editHospData, name: e.target.value })} error={editErrors.name} />
                  <Field label="Location / Area" name="location" required value={editHospData.location} onChange={(e) => setEditHospData({ ...editHospData, location: e.target.value })} error={editErrors.location} />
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
              ) : (
                /* Institution Fields Form */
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
              )}

              <div className="flex gap-4 justify-end border-t border-slate-100 pt-6 mt-6">
                <button
                  onClick={handleCancelEdit}
                  className="px-5 py-2.5 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  disabled={saving}
                  className="px-5 py-2.5 bg-amber-700 text-white rounded-lg hover:bg-amber-800 font-semibold transition disabled:opacity-50 flex items-center gap-2"
                >
                  {saving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Right 1 Col: Linked Reports */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-8 flex flex-col">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-slate-900">Linked Reports</h3>
            <p className="text-xs text-slate-500 mt-1">Reports associated with this profile</p>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 max-h-[500px] pr-2">
            {reportsLoading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-700" />
              </div>
            ) : reports.length === 0 ? (
              <div className="text-center py-12 text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                <FileText className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                <p className="text-sm font-semibold">No Reports Linked</p>
                <p className="text-xs mt-1">Marketers haven't linked reports yet.</p>
              </div>
            ) : (
              reports.map((report) => (
                <div
                  key={report.id}
                  onClick={() => router.push(`/reports/${report.id}`)}
                  className="bg-slate-50 hover:bg-amber-50/50 rounded-2xl p-4 border border-slate-100 hover:border-amber-200 transition-all cursor-pointer flex justify-between items-center group"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 truncate group-hover:text-amber-800 transition">
                      {report.activity}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                      <span>{report.marketerName}</span>
                      <span>&middot;</span>
                      <span>{formatDate(report.reportDate)}</span>
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-amber-700 transition flex-shrink-0 ml-3" />
                </div>
              ))
            )}
          </div>

        </div>

      </div>
    </div>
  );
}

export default function ProfileDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center items-center h-screen bg-[#f5f0e6]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-700" />
        </div>
      }
    >
      <ProfileDetailsContent />
    </Suspense>
  );
}
