/**
 * Admin Profiles Management Page
 * View, search, filter, and manage all Hospital and Institution profiles.
 */

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { getHospitalProfiles, getInstitutionProfiles } from '@/lib/firestore';
import { HospitalProfile, InstitutionProfile } from '@/types';
import { formatDate } from '@/utils/helpers';
import { Search, Building, HeartPulse, Filter, RotateCcw, ChevronRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { DataTable } from '@/components';

type UnifiedProfile = (HospitalProfile | InstitutionProfile) & {
  profileType: 'hospital' | 'institution';
  status?: 'active' | 'inactive';
};

export default function AdminProfilesPage() {
  const router = useRouter();

  const [profiles, setProfiles] = useState<UnifiedProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [keyword, setKeyword] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'hospital' | 'institution'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  useEffect(() => {
    const fetchProfiles = async () => {
      try {
        setLoading(true);
        const [hospitals, institutions] = await Promise.all([
          getHospitalProfiles(),
          getInstitutionProfiles(),
        ]);
        const merged: UnifiedProfile[] = [
          ...hospitals.map((h) => ({ ...h, profileType: 'hospital' as const })),
          ...institutions.map((i) => ({ ...i, profileType: 'institution' as const })),
        ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setProfiles(merged);
      } catch (err: any) {
        setError(err.message || 'Failed to load profiles');
      } finally {
        setLoading(false);
      }
    };

    fetchProfiles();
  }, []);

  const resetFilters = () => {
    setKeyword('');
    setTypeFilter('all');
    setStatusFilter('all');
  };

  const filteredProfiles = useMemo(() => {
    const lower = keyword.trim().toLowerCase();
    return profiles.filter((p) => {
      if (typeFilter !== 'all' && p.profileType !== typeFilter) return false;
      
      const status = p.status || 'active';
      if (statusFilter !== 'all' && status !== statusFilter) return false;

      if (lower) {
        const searchable = [
          p.name,
          p.location,
          p.district,
          p.state,
          p.spocName,
          p.headName,
          p.headContact,
          p.spocContact,
        ]
          .join(' ')
          .toLowerCase();
        if (!searchable.includes(lower)) return false;
      }

      return true;
    });
  }, [profiles, keyword, typeFilter, statusFilter]);

  const handleRowClick = (profile: UnifiedProfile) => {
    router.push(`/admin/profiles/${profile.id}?type=${profile.profileType}`);
  };

  return (
    <div className="p-8 bg-[#f5f0e6] min-h-screen">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#3f2d1f]">Profiles Management</h1>
        <p className="text-[#5f4a3b] mt-2">
          Monitor, filter, and edit all Hospital and Institution profiles.
        </p>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          {/* Search */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-800 mb-2">Search Profiles</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Search by name, location, contact..."
                className="w-full h-11 pl-10 pr-4 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200 text-sm bg-white"
              />
            </div>
          </div>

          {/* Type Filter */}
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-2">Profile Type</label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="w-full h-11 px-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200 text-sm bg-white"
            >
              <option value="all">All Types</option>
              <option value="hospital">Hospitals</option>
              <option value="institution">Institutions</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-2">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="w-full h-11 px-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200 text-sm bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-slate-100">
          <button
            onClick={resetFilters}
            className="px-5 py-2.5 border border-slate-300 text-slate-700 bg-white rounded-lg hover:bg-slate-50 transition text-sm font-medium flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Filters
          </button>
        </div>
      </div>

      {/* Profiles DataTable */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <DataTable
          columns={[
            {
              key: 'profileType',
              label: 'Type',
              sortable: true,
              render: (val) => (
                <span className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                  val === 'hospital' ? 'bg-rose-50 text-rose-700' : 'bg-blue-50 text-blue-700'
                }`}>
                  {val === 'hospital' ? <HeartPulse className="w-3.5 h-3.5" /> : <Building className="w-3.5 h-3.5" />}
                  {val}
                </span>
              ),
            },
            { key: 'name', label: 'Profile Name', sortable: true, className: 'font-semibold' },
            { key: 'location', label: 'Location', sortable: true },
            { key: 'district', label: 'District', sortable: true },
            { key: 'spocName', label: 'Contact Person', sortable: true },
            { key: 'spocContact', label: 'Phone' },
            {
              key: 'status',
              label: 'Status',
              sortable: true,
              render: (val) => {
                const status = val || 'active';
                return (
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                    status === 'active' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}>
                    {status === 'active' ? 'Active' : 'Inactive'}
                  </span>
                );
              },
            },
            {
              key: 'createdAt',
              label: 'Created Date',
              sortable: true,
              render: (val) => formatDate(val),
            },
            {
              key: 'id',
              label: '',
              render: (_, row) => (
                <button
                  onClick={() => handleRowClick(row)}
                  className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-amber-700 transition"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              ),
            },
          ]}
          data={filteredProfiles}
          keyField="id"
          onRowClick={handleRowClick}
          isLoading={loading}
          emptyMessage="No profiles found matching search criteria."
          pageSize={10}
        />
      </div>
    </div>
  );
}
