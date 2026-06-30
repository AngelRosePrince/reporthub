/**
 * Marketer Dashboard Page
 * Displays marketer statistics and analytics charts
 */

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { DashboardCard, AnalyticsCharts } from '@/components';
import { getMarketerStats, getMarketerReports } from '@/lib/firestore';
import { useAuth } from '@/hooks/useAuth';
import { MarketerStats, Report } from '@/types';
import { FileText, Calendar, TrendingUp, Clock } from 'lucide-react';


// Maps activity names to profile categories for the pie chart
function getProfileCategory(activity: string): string {
  const lower = activity.toLowerCase();
  if (lower.includes('hospital')) return 'Hospital Profiles';
  if (lower.includes('institute') || lower.includes('institution')) return 'Institution Profiles';
  if (lower.includes('college')) return 'College Profiles';
  if (lower.includes('school')) return 'School Profiles';
  if (lower.includes('campaign')) return 'Campaign Activities';
  if (lower.includes('conference')) return 'Conference Activities';
  return 'Other Activities';
}

export default function MarketerDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<MarketerStats | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    if (!user?.uid) return;

    try {
      setLoading(true);
      const [marketerStats, reportsData] = await Promise.all([
        getMarketerStats(user.uid),
        getMarketerReports(user.uid),
      ]);

      setStats(marketerStats);
      setReports(reportsData);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load marketer data';
      setError(message);
      console.error('Error loading marketer data:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user?.uid) {
      loadData();
    }
  }, [user]);

  const activityDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    reports.forEach((report) => {
      counts[report.activity] = (counts[report.activity] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [reports]);

  // Profile type distribution for the pie chart (Item 12)
  const profileTypeDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    reports.forEach((report) => {
      const category = getProfileCategory(report.activity || '');
      counts[category] = (counts[category] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [reports]);

  const monthlyCounts = useMemo(() => {
    const today = new Date();
    const months = Array.from({ length: 6 }, (_, index) => {
      const month = new Date(today.getFullYear(), today.getMonth() - (5 - index), 1);
      return {
        name: month.toLocaleString('default', { month: 'short', year: 'numeric' }),
        count: 0,
      };
    });

    reports.forEach((report) => {
      const reportDate = new Date(report.reportDate);
      const label = reportDate.toLocaleString('default', { month: 'short', year: 'numeric' });
      const entry = months.find((item) => item.name === label);
      if (entry) {
        entry.count += 1;
      }
    });

    return months;
  }, [reports]);

  const activityTotals = useMemo(
    () =>
      activityDistribution.map((item) => ({
        activity: item.name,
        total: item.value,
      })),
    [activityDistribution]
  );

  if (error) {
    return (
      <div className="p-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700">Error loading dashboard: {error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 bg-[#f5f0e6] min-h-screen">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#3f2d1f]">Dashboard</h1>
        <p className="text-[#5f4a3b] mt-2">
          Welcome back, {user?.name}. Here&apos;s your report overview.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <DashboardCard
          title="Total Reports"
          value={stats?.totalReports || 0}
          icon={<FileText className="w-8 h-8 text-[#6f4e37]" />}
          bgColor="bg-[#f5f0e6]"
          textColor="text-[#6f4e37]"
        />
        <DashboardCard
          title="Reports Today"
          value={stats?.reportsToday || 0}
          icon={<Clock className="w-8 h-8 text-[#a67b5b]" />}
          bgColor="bg-[#f5f0e6]"
          textColor="text-[#a67b5b]"
        />
        <DashboardCard
          title="This Week"
          value={stats?.reportsThisWeek || 0}
          icon={<TrendingUp className="w-8 h-8 text-[#8b6244]" />}
          bgColor="bg-[#f5f0e6]"
          textColor="text-[#8b6244]"
        />
        <DashboardCard
          title="This Month"
          value={stats?.reportsThisMonth || 0}
          icon={<Calendar className="w-8 h-8 text-[#c8b6a6]" />}
          bgColor="bg-[#f5f0e6]"
          textColor="text-[#6f4e37]"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-24">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#6f4e37]"></div>
        </div>
      ) : (
        <AnalyticsCharts
          activityDistribution={activityDistribution}
          monthlyCounts={monthlyCounts}
          activityTotals={activityTotals}
        />
      )}


    </div>
  );
}
