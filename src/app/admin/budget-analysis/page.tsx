/**
 * Admin Budget Analysis Page
 * Track and analyze budgets across all reports using visitCost field
 */

'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { getAllReports, getAllMarketers } from '@/lib/firestore';
import { Report, User } from '@/types';
import { formatDate, formatDateString } from '@/utils/helpers';
import { DashboardCard, DataTable } from '@/components';
import {
  DollarSign,
  TrendingUp,
  Search,
  Download,
  Activity,
  RotateCcw,
  SlidersHorizontal,
  ChevronDown,
  Users,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line,
} from 'recharts';
import * as XLSX from 'xlsx';

// ─── Color Palettes ──────────────────────────────────────────────────────────

/** Blue, Green, Purple, Orange, Cyan, Indigo for Activity bar chart */
const BAR_COLORS_DISTINCT = ['#3B82F6', '#10B981', '#8B5CF6', '#F97316', '#06B6D4', '#6366F1'];

/** Pie chart palette — distinct from bar charts */
const PIE_COLORS = ['#0D9488', '#F43F5E', '#F59E0B', '#8B5CF6', '#14B8A6', '#EC4899', '#6366F1'];

// ─── Professional Tooltip ────────────────────────────────────────────────────
const TOOLTIP_STYLE: React.CSSProperties = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '12px',
  boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
  padding: '0',
  fontSize: '13px',
};

const CustomBarTooltip = ({ active, payload, totalBudget }: any) => {
  if (!active || !payload || payload.length === 0) return null;
  const data = payload[0].payload;
  const pct = totalBudget > 0 ? ((data.budget / totalBudget) * 100).toFixed(1) : '0';
  
  return (
    <div style={TOOLTIP_STYLE}>
      <div className="px-4 py-2 border-b border-slate-100">
        <p className="font-semibold text-slate-800 text-sm">{data.name}</p>
      </div>
      <div className="px-4 py-3 space-y-1.5">
        <div className="flex items-center justify-between gap-6">
          <span className="text-slate-600">Reports Count</span>
          <span className="font-bold text-slate-900">{data.count}</span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="text-slate-600">Budget Amount</span>
          <span className="font-bold text-slate-900">{formatRupee(data.budget)}</span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="text-slate-600">Contribution</span>
          <span className="font-bold text-slate-900">{pct}%</span>
        </div>
      </div>
    </div>
  );
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getVisitCost(report: Report): number {
  const raw = report.activityData?.['visitCost'];
  if (raw === undefined || raw === null || raw === '') return 0;
  const parsed = parseFloat(String(raw));
  return isNaN(parsed) ? 0 : parsed;
}

function formatRupee(value: number): string {
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

// ─── Dual Range Slider ────────────────────────────────────────────────────────

interface DualRangeSliderProps {
  min: number;
  max: number;
  minValue: number;
  maxValue: number;
  onMinChange: (v: number) => void;
  onMaxChange: (v: number) => void;
}

const DualRangeSlider: React.FC<DualRangeSliderProps> = ({
  min,
  max,
  minValue,
  maxValue,
  onMinChange,
  onMaxChange,
}) => {
  const pct = (v: number) => ((v - min) / (max - min)) * 100;

  const handleMin = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = Math.min(Number(e.target.value), maxValue - 1000);
    onMinChange(v);
  };

  const handleMax = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = Math.max(Number(e.target.value), minValue + 1000);
    onMaxChange(v);
  };

  return (
    <div className="w-full flex flex-col gap-3">
      {/* Track & Slider Handles */}
      <div className="relative w-full h-6 flex items-center">
        {/* Track Background */}
        <div className="absolute left-0 right-0 h-2 bg-slate-300 rounded-full" />
        
        {/* Active Range Fill */}
        <div
          className="absolute h-2 bg-[#C86408] rounded-full"
          style={{
            left: `${pct(minValue)}%`,
            right: `${100 - pct(maxValue)}%`,
          }}
        />

        {/* Range Inputs */}
        <input
          type="range"
          min={min}
          max={max}
          step={1000}
          value={minValue}
          onChange={handleMin}
          className="absolute w-full h-6 appearance-none bg-transparent cursor-pointer range-thumb-amber pointer-events-none"
          style={{ zIndex: minValue > max - 1000 ? 5 : 3, outline: 'none' }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={1000}
          value={maxValue}
          onChange={handleMax}
          className="absolute w-full h-6 appearance-none bg-transparent cursor-pointer range-thumb-amber pointer-events-none"
          style={{ zIndex: 4, outline: 'none' }}
        />
      </div>

      {/* Minimum and Maximum value labels */}
      <div className="flex justify-between text-sm font-semibold text-slate-500 select-none px-1">
        <span>{formatRupee(min)}</span>
        <span>{formatRupee(max)}</span>
      </div>

      {/* Selected Budget badge */}
      <div className="flex justify-center mt-2">
        <span className="inline-flex items-center gap-2 px-6 py-2 bg-[#fef3c7] border border-[#f59e0b] rounded-full text-[15px] font-bold text-[#d97706] shadow-sm select-none">
          {formatRupee(minValue)}
          <span>—</span>
          {formatRupee(maxValue)}
        </span>
      </div>
    </div>
  );
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function BudgetAnalysisPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [marketers, setMarketers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ── Filter state ────────────────────────────────────────────────────────
  const [keyword, setKeyword] = useState('');
  const [marketerFilter, setMarketerFilter] = useState('');
  const [activityType, setActivityType] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Range slider state — ₹0 to ₹50,000
  const RANGE_MIN = 0;
  const RANGE_MAX = 50000;
  const [minCost, setMinCost] = useState(RANGE_MIN);
  const [maxCost, setMaxCost] = useState(RANGE_MAX);
  const [sliderActive, setSliderActive] = useState(false);

  const [appliedFilters, setAppliedFilters] = useState({
    marketer: '',
    activity: '',
    dateFrom: '',
    dateTo: '',
    minCost: RANGE_MIN,
    maxCost: RANGE_MAX,
    sliderActive: false,
  });

  // ── Data fetching ────────────────────────────────────────────────────────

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

  // ── Derived state ────────────────────────────────────────────────────────

  const uniqueActivityTypes = useMemo(() => {
    return [...new Set(reports.map((r) => r.activity).filter(Boolean))].sort();
  }, [reports]);

  const filteredReports = useMemo(() => {
    const lowerKeyword = keyword.trim().toLowerCase();
    const start = appliedFilters.dateFrom ? new Date(appliedFilters.dateFrom) : null;
    const end = appliedFilters.dateTo ? new Date(appliedFilters.dateTo) : null;
    if (end) end.setHours(23, 59, 59, 999);

    return reports.filter((report) => {
      if (appliedFilters.activity && report.activity !== appliedFilters.activity) return false;
      if (appliedFilters.marketer && report.marketerName !== appliedFilters.marketer) return false;

      if (start || end) {
        const reportDate = new Date(report.reportDate);
        if (start && reportDate < start) return false;
        if (end && reportDate > end) return false;
      }

      // Range slider filter (only when the slider has been moved from defaults)
      if (appliedFilters.sliderActive) {
        const cost = getVisitCost(report);
        if (cost < appliedFilters.minCost || cost > appliedFilters.maxCost) return false;
      }

      if (lowerKeyword) {
        const reportDate = new Date(report.reportDate);
        const searchable = [
          report.id,
          report.serialId,
          report.marketerName,
          report.activity,
          formatDate(reportDate),
          JSON.stringify(report.activityData || {}),
        ].join(' ').toLowerCase();
        if (!searchable.includes(lowerKeyword)) return false;
      }

      return true;
    });
  }, [reports, appliedFilters, keyword]);

  // ── Reset filters ────────────────────────────────────────────────────────

  const applyFilters = () => {
    setAppliedFilters({
      marketer: marketerFilter,
      activity: activityType,
      dateFrom: dateFrom,
      dateTo: dateTo,
      minCost: minCost,
      maxCost: maxCost,
      sliderActive: sliderActive,
    });
  };

  const resetFilters = () => {
    setKeyword('');
    setMarketerFilter('');
    setActivityType('');
    setDateFrom('');
    setDateTo('');
    setMinCost(RANGE_MIN);
    setMaxCost(RANGE_MAX);
    setSliderActive(false);
    setAppliedFilters({
      marketer: '',
      activity: '',
      dateFrom: '',
      dateTo: '',
      minCost: RANGE_MIN,
      maxCost: RANGE_MAX,
      sliderActive: false,
    });
  };

  // When slider changes, mark it as active
  const handleMinChange = (v: number) => {
    setMinCost(v);
    setSliderActive(true);
  };
  const handleMaxChange = (v: number) => {
    setMaxCost(v);
    setSliderActive(true);
  };

  // ── Analytics ─────────────────────────────────────────────────────────────

  const stats = useMemo(() => {
    const costs = filteredReports.map(getVisitCost).filter((c) => c > 0);
    const total = costs.reduce((acc, val) => acc + val, 0);
    const avg = costs.length > 0 ? total / costs.length : 0;
    const max = costs.length > 0 ? Math.max(...costs) : 0;

    return {
      total,
      avg,
      max,
      activities: filteredReports.length,
      marketers: new Set(filteredReports.map((r) => r.marketerName)).size,
    };
  }, [filteredReports]);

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

  const budgetByActivity = useMemo(() => {
    const map: Record<string, { budget: number; count: number }> = {};
    filteredReports.forEach((r) => {
      if (r.activity) {
        if (!map[r.activity]) map[r.activity] = { budget: 0, count: 0 };
        map[r.activity].budget += getVisitCost(r);
        map[r.activity].count += 1;
      }
    });
    return Object.entries(map)
      .map(([name, data]) => ({ name, budget: data.budget, count: data.count }))
      .sort((a, b) => b.budget - a.budget);
  }, [filteredReports]);

  const monthlyBudgetTrend = useMemo(() => {
    const map: Record<string, number> = {};
    filteredReports.forEach((r) => {
      const date = new Date(r.reportDate);
      const label = date.toLocaleString('default', { month: 'short', year: 'numeric' });
      map[label] = (map[label] || 0) + getVisitCost(r);
    });
    return Object.entries(map)
      .map(([name, budget]) => ({ name, budget }))
      .sort((a, b) => new Date(a.name).getTime() - new Date(b.name).getTime());
  }, [filteredReports]);

  // ── Export ────────────────────────────────────────────────────────────────

  const handleExportExcel = () => {
    const dataToExport = filteredReports.map((report) => ({
      'Report ID': report.serialId || report.id.slice(0, 8),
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

  const hasActiveFilters = !!(
    appliedFilters.marketer || 
    appliedFilters.activity || 
    appliedFilters.dateFrom || 
    appliedFilters.dateTo || 
    appliedFilters.sliderActive || 
    keyword
  );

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
      <div className="bg-white rounded-[24px] shadow-sm border border-slate-200 p-[40px] mb-8 flex flex-col gap-[36px]">
        {/* Row 1 */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-[32px]">
          {/* Marketer */}
          <div className="relative flex flex-col justify-end">
            <label className="block text-sm font-semibold text-[#1e293b] mb-[14px]">Marketer</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-[18px] flex items-center text-slate-400 pointer-events-none">
                <Users className="w-5 h-5" />
              </span>
              <select
                value={marketerFilter}
                onChange={(e) => setMarketerFilter(e.target.value)}
                className="w-full h-[56px] pl-[46px] pr-[18px] border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C86408] text-[15px] bg-white appearance-none cursor-pointer text-slate-800 placeholder-slate-400"
              >
                <option value="">All Marketers</option>
                {marketers.map((m) => (
                  <option key={m.uid} value={m.name}>{m.name}</option>
                ))}
              </select>
              <span className="absolute inset-y-0 right-[18px] flex items-center text-slate-400 pointer-events-none">
                <ChevronDown className="w-5 h-5" />
              </span>
            </div>
          </div>

          {/* Activity Type */}
          <div className="relative flex flex-col justify-end">
            <label className="block text-sm font-semibold text-[#1e293b] mb-[14px]">Activity Type</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-[18px] flex items-center text-slate-400 pointer-events-none">
                <SlidersHorizontal className="w-5 h-5" />
              </span>
              <select
                value={activityType}
                onChange={(e) => setActivityType(e.target.value)}
                className="w-full h-[56px] pl-[46px] pr-[18px] border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C86408] text-[15px] bg-white appearance-none cursor-pointer text-slate-800 placeholder-slate-400"
              >
                <option value="">All Activity Types</option>
                {uniqueActivityTypes.map((activity, index) => (
                  <option key={index} value={activity}>{activity}</option>
                ))}
              </select>
              <span className="absolute inset-y-0 right-[18px] flex items-center text-slate-400 pointer-events-none">
                <ChevronDown className="w-5 h-5" />
              </span>
            </div>
          </div>

          {/* Date From */}
          <div className="relative flex flex-col justify-end">
            <label className="block text-sm font-semibold text-[#1e293b] mb-[14px]">Date From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full h-[56px] px-[18px] border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C86408] text-[15px] bg-white text-slate-800"
            />
          </div>

          {/* Date To */}
          <div className="relative flex flex-col justify-end">
            <label className="block text-sm font-semibold text-[#1e293b] mb-[14px]">Date To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full h-[56px] px-[18px] border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C86408] text-[15px] bg-white text-slate-800"
            />
          </div>
        </div>

        {/* Row 2 */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-[32px]">
          {/* Live Search */}
          <div className="md:col-span-1 relative flex flex-col">
            <label className="block text-sm font-semibold text-[#1e293b] mb-[14px]">Search</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-[18px] flex items-center text-slate-400 pointer-events-none">
                <Search className="w-5 h-5" />
              </span>
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Search reports..."
                className="w-full h-[56px] pl-[46px] pr-[18px] border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C86408] text-[15px] bg-white transition text-slate-800 placeholder-slate-400"
              />
            </div>
          </div>

          {/* Budget Range Slider */}
          <div className="md:col-span-2 relative flex flex-col">
            <label className="block text-sm font-semibold text-[#1e293b] mb-[14px]">Budget Range</label>
            <div className="bg-slate-100 border border-slate-200 rounded-xl px-[24px] py-[20px] h-[140px] flex flex-col justify-center">
              <DualRangeSlider
                min={RANGE_MIN}
                max={RANGE_MAX}
                minValue={minCost}
                maxValue={maxCost}
                onMinChange={handleMinChange}
                onMaxChange={handleMaxChange}
              />
            </div>
          </div>

          {/* Buttons */}
          <div className="md:col-span-1 flex flex-col justify-end gap-[20px] h-full">
            <button
              onClick={applyFilters}
              className="w-full h-[60px] flex items-center justify-center gap-2 bg-gradient-to-r from-[#e67300] to-[#C86408] hover:from-[#d66b00] hover:to-[#b35907] text-white font-bold rounded-xl transition text-[16px] whitespace-nowrap shadow-sm"
            >
              <SlidersHorizontal className="w-5 h-5 text-white" />
              Apply Filters
            </button>
            <button
              onClick={resetFilters}
              className="w-full h-[60px] flex items-center justify-center gap-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-semibold rounded-xl transition text-[16px] whitespace-nowrap"
            >
              <RotateCcw className="w-5 h-5 text-slate-800" />
              Reset
            </button>
          </div>
        </div>

        {/* Active filter indicator */}
        {hasActiveFilters && (
          <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap gap-2 items-center">
            <span className="text-xs text-slate-500 font-medium">Active filters:</span>
            {appliedFilters.marketer && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 text-xs rounded-full font-medium border border-blue-100">
                Marketer: {appliedFilters.marketer}
              </span>
            )}
            {appliedFilters.activity && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 text-xs rounded-full font-medium border border-blue-100">
                Activity: {appliedFilters.activity}
              </span>
            )}
            {appliedFilters.dateFrom && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 text-xs rounded-full font-medium border border-blue-100">
                From: {formatDateString(appliedFilters.dateFrom)}
              </span>
            )}
            {appliedFilters.dateTo && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 text-xs rounded-full font-medium border border-blue-100">
                To: {formatDateString(appliedFilters.dateTo)}
              </span>
            )}
            {appliedFilters.sliderActive && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 text-xs rounded-full font-medium border border-blue-100">
                Cost: {formatRupee(appliedFilters.minCost)} – {formatRupee(appliedFilters.maxCost)}
              </span>
            )}
            {keyword && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 text-xs rounded-full font-medium border border-blue-100">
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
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
              {/* Budget by Activity Type — Blue horizontal bar */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                <h2 className="text-lg font-bold text-slate-800 mb-6">Budget by Activity Type</h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={budgetByActivity.slice(0, 6)}
                      layout="vertical"
                      margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                      <XAxis
                        type="number"
                        tickFormatter={(val) => `₹${val.toLocaleString('en-IN')}`}
                        tick={{ fontSize: 11 }}
                      />
                      <YAxis dataKey="name" type="category" width={130} tick={{ fontSize: 11 }} />
                      <Tooltip content={<CustomBarTooltip totalBudget={stats.total} />} cursor={{ fill: '#f8fafc' }} />
                      <Bar dataKey="budget" radius={[0, 6, 6, 0]}>
                        {budgetByActivity.slice(0, 6).map((_, i) => (
                          <Cell key={i} fill={BAR_COLORS_DISTINCT[i % BAR_COLORS_DISTINCT.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Budget by Marketer — Pie with distinct palette */}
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
                        paddingAngle={3}
                        dataKey="budget"
                        nameKey="name"
                        stroke="transparent"
                      >
                        {budgetByMarketer.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: '#fff',
                          border: '1px solid #e2e8f0',
                          borderRadius: '12px',
                          boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
                          fontSize: '13px',
                        }}
                        formatter={(value: number, name: string) => [
                          `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`,
                          name,
                        ]}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Monthly Budget Trend — full width, amber line */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 lg:col-span-2">
                <h2 className="text-lg font-bold text-slate-800 mb-6">Monthly Budget Trend</h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthlyBudgetTrend}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis
                        tickFormatter={(val) => `₹${val.toLocaleString('en-IN')}`}
                        tick={{ fontSize: 11 }}
                      />
                      <Tooltip
                        contentStyle={{
                          background: '#fff',
                          border: '1px solid #e2e8f0',
                          borderRadius: '12px',
                          boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
                          fontSize: '13px',
                        }}
                        formatter={(value: number) => [
                          `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`,
                          'Visit Cost',
                        ]}
                      />
                      <Line
                        type="monotone"
                        dataKey="budget"
                        stroke="#F59E0B"
                        strokeWidth={3}
                        dot={{ r: 5, fill: '#F59E0B', strokeWidth: 0 }}
                        activeDot={{ r: 7, fill: '#D97706', stroke: '#FDE68A', strokeWidth: 2 }}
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
                  render: (_: string, row: Report) => (
                    <span className="font-mono text-xs font-semibold text-amber-800 bg-amber-50 px-2 py-1 rounded">
                      {(row as Report & { serialId?: string }).serialId || row.id.slice(0, 8)}
                    </span>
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

      {/* Slider CSS */}
      <style jsx global>{`
        .range-thumb-amber {
          pointer-events: none;
        }
        .range-thumb-amber::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #f59e0b;
          border: 3px solid #ffffff;
          box-shadow: 0 2px 6px rgba(0,0,0,0.2);
          cursor: pointer;
          transition: box-shadow 0.2s;
          pointer-events: auto;
        }
        .range-thumb-amber::-webkit-slider-thumb:hover {
          box-shadow: 0 2px 12px rgba(245, 158, 11, 0.5);
        }
        .range-thumb-amber::-moz-range-thumb {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #f59e0b;
          border: 3px solid #ffffff;
          box-shadow: 0 2px 6px rgba(0,0,0,0.2);
          cursor: pointer;
          pointer-events: auto;
        }
      `}</style>
    </div>
  );
}
