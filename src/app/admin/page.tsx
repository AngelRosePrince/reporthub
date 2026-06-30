/**
 * Admin Dashboard Page
 * Full organisation-wide analytics and reporting overview for administrators.
 */

'use client';

import React, { useState, useEffect } from 'react';
import { DashboardCard, AdminAnalyticsCharts } from '@/components';
import {
  getAdminStats,
  getAllReports,
  getAllMarketers,
  getHospitalProfiles,
  getInstitutionProfiles,
} from '@/lib/firestore';
import { AdminStats, Report, User, HospitalProfile, InstitutionProfile } from '@/types';
import { Users, FileText, TrendingUp, Calendar } from 'lucide-react';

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
    <div className="p-8 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Admin Dashboard</h1>
        <p className="text-slate-600 mt-2">
          Organisation-wide reporting analytics and insights.
        </p>
      </div>

      {/* ── Summary Cards ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <DashboardCard
          title="Total Marketers"
          value={stats?.totalMarketers || 0}
          icon={<Users className="w-6 h-6 text-indigo-600" />}
          bgColor="bg-white"
          textColor="text-indigo-600"
        />
        <DashboardCard
          title="Active Marketers"
          value={stats?.activeMarketers || 0}
          icon={<TrendingUp className="w-6 h-6 text-emerald-600" />}
          bgColor="bg-white"
          textColor="text-emerald-600"
        />
        <DashboardCard
          title="Total Reports"
          value={stats?.totalReports || 0}
          icon={<FileText className="w-6 h-6 text-violet-600" />}
          bgColor="bg-white"
          textColor="text-violet-600"
        />
        <DashboardCard
          title="Reports This Month"
          value={stats?.reportsSubmittedThisMonth || 0}
          icon={<Calendar className="w-6 h-6 text-cyan-600" />}
          bgColor="bg-white"
          textColor="text-cyan-600"
        />
      </div>

      {/* ── Analytics Charts ───────────────────────────────────────────── */}
      {loading ? (
        <div className="flex justify-center py-24">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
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
