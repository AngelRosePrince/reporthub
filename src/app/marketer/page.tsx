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
import Link from 'next/link';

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
          Welcome back, {user?.name}. Here's your report overview.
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

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link
          href="/marketer/reports"
          className="bg-white border border-[#d6b88c] rounded-3xl p-6 hover:shadow-lg transition"
        >
          <FileText className="w-8 h-8 text-[#6f4e37] mb-3" />
          <h3 className="font-semibold text-[#3f2d1f]">Manage My Reports</h3>
          <p className="text-sm text-[#5f4a3b]">Review your submissions and edit existing reports.</p>
        </Link>
        <Link
          href="/reports/create"
          className="bg-white border border-[#d6b88c] rounded-3xl p-6 hover:shadow-lg transition"
        >
          <Clock className="w-8 h-8 text-[#a67b5b] mb-3" />
          <h3 className="font-semibold text-[#3f2d1f]">Submit New Report</h3>
          <p className="text-sm text-[#5f4a3b]">Capture your latest activity and share progress.</p>
        </Link>
      </div>
    </div>
  );
}
