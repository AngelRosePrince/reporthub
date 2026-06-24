/**
 * Admin Budget Analysis Page
 * Track and analyze budgets across all reports using visitCost field
 */

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { getAllReports, getAllMarketers } from '@/lib/firestore';
import { Report, User } from '@/types';
import { formatDate, formatDateString } from '@/utils/helpers';
import { DashboardCard, DataTable } from '@/components';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Search,
  Download,
  Activity,
  Users,
  RotateCcw,
  Filter,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line,
} from 'recharts';
import * as XLSX from 'xlsx';

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Safely parse visitCost from a report's activityData.
 * The ReportForm stores the value under the key "visitCost" inside activityData.
 * Returns 0 for null / undefined / empty / NaN values.
 */
function getVisitCost(report: Report): number {
  const raw = report.activityData?.['visitCost'];
  if (raw === undefined || raw === null || raw === '') return 0;
  const parsed = parseFloat(String(raw));
  return isNaN(parsed) ? 0 : parsed;
}

/** Format a number as Indian Rupee string */
function formatRupee(value: number): string {
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function BudgetAnalysisPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [marketers, setMarketers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter state
  const [keyword, setKeyword] = useState('');
  const [marketerFilter, setMarketerFilter] = useState('');
  const [activityType, setActivityType] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');

  const COLORS = [
    '#8b6244', '#a67b5b', '#c8b6a6', '#6f4e37',
    '#e2d4c8', '#d6b88c', '#3f2d1f', '#f5f0e6',
  ];

  // ── Data fetching ──────────────────────────────────────────────────────────

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [reportsData, marketersData] = await Promise.all([
        getAllReports(),
        getAllMarketers(),
      ]);
      setReports(reportsData);
      setMarketers(marketersData);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load budget data';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  // ── Derived / memoised state ───────────────────────────────────────────────

  const uniqueActivityTypes = useMemo(() => {
    return [...new Set(reports.map((r) => r.activity).filter(Boolean))].sort();
  }, [reports]);

  /**
   * filteredReports reacts immediately to ALL filter state changes.
   * No manual "Apply" button is needed for the filter to take effect —
   * the Apply button simply triggers the same memo by committing the draft state.
   */
  const filteredReports = useMemo(() => {
    const lowerKeyword = keyword.trim().toLowerCase();
    const start = dateFrom ? new Date(dateFrom) : null;
    const end = dateTo ? new Date(dateTo) : null;
    if (end) end.setHours(23, 59, 59, 999);

    const minB = minBudget !== '' ? parseFloat(minBudget) : null;
    const maxB = maxBudget !== '' ? parseFloat(maxBudget) : null;

    return reports.filter((report) => {
      // Activity type filter
      if (activityType && report.activity !== activityType) return false;

      // Marketer filter
      if (marketerFilter && report.marketerName !== marketerFilter) return false;

      // Date range filter
      if (start || end) {
        const reportDate = new Date(report.reportDate);
        if (start && reportDate < start) return false;
        if (end && reportDate > end) return false;
      }

      // Budget range filter
      const cost = getVisitCost(report);
      if (minB !== null && cost < minB) return false;
      if (maxB !== null && cost > maxB) return false;

      // Keyword search
      if (lowerKeyword) {
        const reportDate = new Date(report.reportDate);
        const searchable = [
          report.id,
          report.marketerName,
          report.activity,
          formatDate(reportDate),
          JSON.stringify(report.activityData || {}),
        ].join(' ').toLowerCase();
        if (!searchable.includes(lowerKeyword)) return false;
      }

      return true;
    });
  }, [reports, activityType, marketerFilter, dateFrom, dateTo, minBudget, maxBudget, keyword]);

  // ── Reset filters ──────────────────────────────────────────────────────────

  const resetFilters = () => {
    setKeyword('');
    setMarketerFilter('');
    setActivityType('');
    setDateFrom('');
    setDateTo('');
    setMinBudget('');
    setMaxBudget('');
  };

  // ── Analytics ──────────────────────────────────────────────────────────────

  const stats = useMemo(() => {
    const costs = filteredReports.map(getVisitCost).filter((c) => c > 0);
    const total = costs.reduce((acc, val) => acc + val, 0);
    const avg = costs.length > 0 ? total / costs.length : 0;
    const max = costs.length > 0 ? Math.max(...costs) : 0;
    const min = costs.length > 0 ? Math.min(...costs) : 0;
    const uniqueMarketersCount = new Set(filteredReports.map((r) => r.marketerName)).size;

    return {
      total,
      avg,
      max,
      min,
      activities: filteredReports.length,
      marketers: uniqueMarketersCount,
    };
  }, [filteredReports]);

  /** Budget by marketer — SUM(visitCost) GROUP BY marketerName */
  const budgetByMarketer = useMemo(() => {
    const map: Record<string, number> = {};
    filteredReports.forEach((r) => {
      if (r.marketerName) {
        map[r.marketerName] = (map[r.marketerName] || 0) + getVisitCost(r);
      }
    });
    return Object.entries(map)
      .map(([name, budget]) => ({ name, budget }))
      .sort((a, b) => b.budget - a.budget);
  }, [filteredReports]);

  /** Budget by activity type — SUM(visitCost) GROUP BY activity */
  const budgetByActivity = useMemo(() => {
    const map: Record<string, number> = {};
    filteredReports.forEach((r) => {
      if (r.activity) {
        map[r.activity] = (map[r.activity] || 0) + getVisitCost(r);
      }
    });
    return Object.entries(map)
      .map(([name, budget]) => ({ name, budget }))
      .sort((a, b) => b.budget - a.budget);
  }, [filteredReports]);

  /** Monthly budget trend — SUM(visitCost) GROUP BY month */
  const monthlyBudgetTrend = useMemo(() => {
    const map: Record<string, number> = {};
    filteredReports.forEach((r) => {
      const date = new Date(r.reportDate);
      const label = date.toLocaleString('default', { month: 'short', year: 'numeric' });
      map[label] = (map[label] || 0) + getVisitCost(r);
    });
    // Sort chronologically
    const sorted = Object.entries(map)
      .map(([name, budget]) => ({ name, budget }))
      .sort((a, b) => {
        const dateA = new Date(a.name);
        const dateB = new Date(b.name);
        return dateA.getTime() - dateB.getTime();
      });
    return sorted;
  }, [filteredReports]);

  // ── Export ─────────────────────────────────────────────────────────────────

  const handleExportExcel = () => {
    const dataToExport = filteredReports.map((report) => ({
      'Report ID': report.id,
      'Marketer': report.marketerName,
      'Activity': report.activity,
      'Visit Cost (₹)': getVisitCost(report),
      'Date': formatDate(report.reportDate),
      'Marketing Observation': report.activityData?.['marketingObservation'] || 'N/A',
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Budget Analysis');
    XLSX.writeFile(workbook, 'budget_analysis.xlsx');
  };

  // ── Error state ────────────────────────────────────────────────────────────

  if (error) {
    return (
      <div className="p-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700">{error}</p>
        </div>
      </div>
    );
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="p-8 bg-[#f5f0e6] min-h-screen">
      {/* Page Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#3f2d1f]">Budget Analysis</h1>
          <p className="text-[#5f4a3b] mt-2">
            Track and analyze visit costs across all reports.
          </p>
        </div>
        <button
          onClick={handleExportExcel}
          className="flex items-center gap-2 px-5 py-2.5 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition"
        >
          <Download className="w-5 h-5" />
          Export to Excel
        </button>
      </div>

      {/* ── Filter Bar ─────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-8">
        {/* Row 1: Marketer | Activity Type | Date From | Date To */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          {/* Marketer */}
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-2">Marketer</label>
            <select
              value={marketerFilter}
              onChange={(e) => setMarketerFilter(e.target.value)}
              className="w-full h-11 px-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200 text-sm"
            >
              <option value="">All Marketers</option>
              {marketers.map((m) => (
                <option key={m.uid} value={m.name}>{m.name}</option>
              ))}
            </select>
          </div>

          {/* Activity Type */}
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-2">Activity Type</label>
            <select
              value={activityType}
              onChange={(e) => setActivityType(e.target.value)}
              className="w-full h-11 px-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200 text-sm"
            >
              <option value="">All Activities</option>
              {uniqueActivityTypes.map((activity, index) => (
                <option key={index} value={activity}>{activity}</option>
              ))}
            </select>
          </div>

          {/* Date From */}
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-2">Date From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full h-11 px-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200 text-sm"
            />
          </div>

          {/* Date To */}
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-2">Date To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full h-11 px-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200 text-sm"
            />
          </div>
        </div>

        {/* Row 2: Min Budget | Max Budget | Search | Apply | Reset */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_2fr_auto_auto] gap-4 items-end">
          {/* Min Budget */}
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-2">Min Visit Cost (₹)</label>
            <input
              type="number"
              value={minBudget}
              onChange={(e) => setMinBudget(e.target.value)}
              placeholder="0"
              min="0"
              className="w-full h-11 px-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200 text-sm"
            />
          </div>

          {/* Max Budget */}
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-2">Max Visit Cost (₹)</label>
            <input
              type="number"
              value={maxBudget}
              onChange={(e) => setMaxBudget(e.target.value)}
              placeholder="Any"
              min="0"
              className="w-full h-11 px-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200 text-sm"
            />
          </div>

          {/* Search */}
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-2">Search</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Search reports..."
                className="w-full h-11 pl-9 pr-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200 text-sm"
              />
            </div>
          </div>

          {/* Reset */}
          <button
            onClick={resetFilters}
            className="h-11 px-5 flex items-center gap-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition font-medium text-sm whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>

          {/* Reload */}
          <button
            onClick={loadData}
            className="h-11 px-5 flex items-center gap-2 bg-amber-700 text-white font-semibold rounded-lg hover:bg-amber-800 transition text-sm whitespace-nowrap"
          >
            <Filter className="w-4 h-4" />
            Refresh
          </button>
        </div>

        {/* Active filter indicator */}
        {(marketerFilter || activityType || dateFrom || dateTo || minBudget || maxBudget || keyword) && (
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-2 items-center">
            <span className="text-xs text-slate-500 font-medium">Active filters:</span>
            {marketerFilter && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-800 text-xs rounded-full font-medium">
                Marketer: {marketerFilter}
              </span>
            )}
            {activityType && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-800 text-xs rounded-full font-medium">
                Activity: {activityType}
              </span>
            )}
            {dateFrom && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-800 text-xs rounded-full font-medium">
                From: {formatDateString(dateFrom)}
              </span>
            )}
            {dateTo && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-800 text-xs rounded-full font-medium">
                To: {formatDateString(dateTo)}
              </span>
            )}
            {(minBudget || maxBudget) && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-800 text-xs rounded-full font-medium">
                Cost: ₹{minBudget || '0'} – ₹{maxBudget || '∞'}
              </span>
            )}
            {keyword && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-800 text-xs rounded-full font-medium">
                Search: &quot;{keyword}&quot;
              </span>
            )}
            <span className="text-xs text-slate-500 ml-auto">
              Showing {filteredReports.length} of {reports.length} reports
            </span>
          </div>
        )}
      </div>

      {/* ── Main Content ───────────────────────────────────────────────────── */}
      {loading ? (
        <div className="flex justify-center py-24">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#6f4e37]" />
        </div>
      ) : (
        <>
          {/* ── Summary Cards ──────────────────────────────────────────────── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
            <DashboardCard
              title="Total Budget"
              value={formatRupee(stats.total)}
              icon={<DollarSign className="w-8 h-8 text-[#8b6244]" />}
              bgColor="bg-white"
              textColor="text-[#3f2d1f] text-3xl font-bold"
            />
            <DashboardCard
              title="Average Budget"
              value={formatRupee(stats.avg)}
              icon={<Activity className="w-8 h-8 text-[#a67b5b]" />}
              bgColor="bg-white"
              textColor="text-[#3f2d1f] text-3xl font-bold"
            />
            <DashboardCard
              title="Number of Reports"
              value={stats.activities}
              icon={<Activity className="w-8 h-8 text-[#c8b6a6]" />}
              bgColor="bg-white"
              textColor="text-[#3f2d1f] text-3xl font-bold"
            />
            <DashboardCard
              title="Highest Cost Report"
              value={formatRupee(stats.max)}
              icon={<TrendingUp className="w-8 h-8 text-green-600" />}
              bgColor="bg-white"
              textColor="text-[#3f2d1f] text-3xl font-bold"
            />
          </div>

          {/* ── No data notice ──────────────────────────────────────────────── */}
          {filteredReports.length === 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center mb-8">
              <DollarSign className="mx-auto mb-4 h-12 w-12 text-slate-300" />
              <p className="text-lg font-semibold text-slate-600">No reports found</p>
              <p className="mt-2 text-sm text-slate-400">
                Try adjusting your filters or reset them to see all reports.
              </p>
            </div>
          )}

          {/* ── Charts ─────────────────────────────────────────────────────── */}
          {filteredReports.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Budget by Activity Type (horizontal bar) */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                <h2 className="text-lg font-bold text-slate-800 mb-6">Budget by Activity Type</h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={budgetByActivity.slice(0, 6)}
                      layout="vertical"
                      margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                      <XAxis
                        type="number"
                        tickFormatter={(val) => `₹${val.toLocaleString('en-IN')}`}
                        tick={{ fontSize: 11 }}
                      />
                      <YAxis dataKey="name" type="category" width={130} tick={{ fontSize: 11 }} />
                      <Tooltip
                        formatter={(value: number) => [
                          `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`,
                          'Visit Cost',
                        ]}
                      />
                      <Bar dataKey="budget" fill="#a67b5b" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Budget by Marketer (donut) */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                <h2 className="text-lg font-bold text-slate-800 mb-6">Budget by Marketer</h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={budgetByMarketer}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={2}
                        dataKey="budget"
                        nameKey="name"
                      >
                        {budgetByMarketer.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => [
                          `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`,
                          'Visit Cost',
                        ]}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Monthly Budget Trend (line — full width) */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 lg:col-span-2">
                <h2 className="text-lg font-bold text-slate-800 mb-6">Monthly Budget Trend</h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthlyBudgetTrend}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis
                        tickFormatter={(val) => `₹${val.toLocaleString('en-IN')}`}
                        tick={{ fontSize: 11 }}
                      />
                      <Tooltip
                        formatter={(value: number) => [
                          `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`,
                          'Visit Cost',
                        ]}
                      />
                      <Line
                        type="monotone"
                        dataKey="budget"
                        stroke="#8b6244"
                        strokeWidth={3}
                        dot={{ r: 4 }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* ── Data Table ─────────────────────────────────────────────────── */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4">Budget Details</h2>
            <DataTable
              columns={[
                {
                  key: 'id',
                  label: 'Report ID',
                  render: (val: string) => (
                    <span className="font-mono text-xs text-slate-500">{val.slice(0, 8)}…</span>
                  ),
                },
                { key: 'marketerName', label: 'Marketer', sortable: true },
                { key: 'activity', label: 'Activity', sortable: true },
                {
                  key: 'activityData',
                  label: 'Visit Cost',
                  render: (_: unknown, row: Report) => {
                    const cost = getVisitCost(row);
                    return (
                      <span className={`font-semibold ${cost > 0 ? 'text-green-700' : 'text-slate-400'}`}>
                        {cost > 0 ? formatRupee(cost) : '—'}
                      </span>
                    );
                  },
                },
                {
                  key: 'reportDate',
                  label: 'Date',
                  sortable: true,
                  render: (val: Date) => formatDate(val),
                },
                {
                  key: 'description',
                  label: 'Observation',
                  render: (_: unknown, row: Report) => {
                    const obs = row.activityData?.['marketingObservation'];
                    return (
                      <span
                        className="text-sm text-slate-600 truncate max-w-[200px] block"
                        title={obs}
                      >
                        {obs || '—'}
                      </span>
                    );
                  },
                },
              ]}
              data={filteredReports}
              keyField="id"
              pageSize={10}
            />
          </div>
        </>
      )}
    </div>
  );
}
