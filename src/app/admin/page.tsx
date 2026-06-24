/**
 * Admin Dashboard Page
 * Full organisation-wide analytics and reporting overview for administrators.
 */

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { DashboardCard, AdminAnalyticsCharts } from '@/components';
import {
  getAdminStats,
  getAllReports,
  getAllMarketers,
  getHospitalProfiles,
  getInstitutionProfiles,
} from '@/lib/firestore';
import { AdminStats, Report, User, HospitalProfile, InstitutionProfile } from '@/types';
import { Users, FileText, TrendingUp, Calendar, Building, HeartPulse } from 'lucide-react';

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [marketers, setMarketers] = useState<User[]>([]);
  const [hospitals, setHospitals] = useState<HospitalProfile[]>([]);
  const [institutions, setInstitutions] = useState<InstitutionProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [adminStats, allReports, allMarketers, allHospitals, allInstitutions] =
          await Promise.all([
            getAdminStats(),
            getAllReports(),
            getAllMarketers(),
            getHospitalProfiles(),
            getInstitutionProfiles(),
          ]);

        setStats(adminStats);
        setReports(allReports);
        setMarketers(allMarketers);
        setHospitals(allHospitals);
        setInstitutions(allInstitutions);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to load dashboard data';
        setError(message);
        console.error('Error loading admin data:', err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // ── Error state ──────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="p-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700">Error loading dashboard: {error}</p>
        </div>
      </div>
    );
  }

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="p-8 bg-[#f5f0e6] min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#3f2d1f]">Admin Dashboard</h1>
        <p className="text-[#5f4a3b] mt-2">
          Organisation-wide reporting analytics and insights.
        </p>
      </div>

      {/* ── Summary Cards ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        <DashboardCard
          title="Total Marketers"
          value={stats?.totalMarketers || 0}
          icon={<Users className="w-6 h-6 text-[#6f4e37]" />}
          bgColor="bg-[#f5f0e6]"
          textColor="text-[#6f4e37]"
        />
        <DashboardCard
          title="Active Marketers"
          value={stats?.activeMarketers || 0}
          icon={<TrendingUp className="w-6 h-6 text-[#a67b5b]" />}
          bgColor="bg-[#f5f0e6]"
          textColor="text-[#a67b5b]"
        />
        <DashboardCard
          title="Total Reports"
          value={stats?.totalReports || 0}
          icon={<FileText className="w-6 h-6 text-[#8b6244]" />}
          bgColor="bg-[#f5f0e6]"
          textColor="text-[#8b6244]"
        />
        <DashboardCard
          title="Reports This Month"
          value={stats?.reportsSubmittedThisMonth || 0}
          icon={<Calendar className="w-6 h-6 text-[#c8b6a6]" />}
          bgColor="bg-[#f5f0e6]"
          textColor="text-[#6f4e37]"
        />
        <DashboardCard
          title="Hospitals"
          value={hospitals.length}
          icon={<HeartPulse className="w-6 h-6 text-rose-600" />}
          bgColor="bg-[#f5f0e6]"
          textColor="text-rose-600"
        />
        <DashboardCard
          title="Institutions"
          value={institutions.length}
          icon={<Building className="w-6 h-6 text-blue-600" />}
          bgColor="bg-[#f5f0e6]"
          textColor="text-blue-600"
        />
      </div>

      {/* ── Analytics Charts ───────────────────────────────────────────── */}
      {loading ? (
        <div className="flex justify-center py-24">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#6f4e37]" />
        </div>
      ) : (
        <AdminAnalyticsCharts
          reports={reports}
          hospitals={hospitals}
          institutions={institutions}
        />
      )}
    </div>
  );
}
