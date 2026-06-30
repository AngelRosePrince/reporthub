'use client';

/**
 * AdminAnalyticsCharts Component
 * 3-section organisation-wide analytics for the Admin Dashboard:
 *   Section 1 – Three primary analytics charts (Activity Distribution, Marketer Contribution, Profile Distribution)
 *   Section 2 – Report Analytics (existing, untouched)
 *   Section 3 – Monthly Target Tables (Institution / Hospital tabs)
 */

import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import { Activity, FileText, Users, Building2, Stethoscope, CheckCircle2, Clock, AlertCircle, ChevronRight, Edit3, Save, X } from 'lucide-react';
import { Report, HospitalProfile, InstitutionProfile } from '@/types';

// ─── Color Palettes ───────────────────────────────────────────────────────────

/** Activity Distribution Pie — Blue theme */
const ACTIVITY_PIE_COLORS = [
  '#2563EB', // Blue — Follow-up Institutions
  '#4F46E5', // Indigo — Follow-up Hospitals
  '#06B6D4', // Cyan — Campaigns
  '#7C3AED', // Purple — Conferences
];

/** Marketer Contribution Pie */
const MARKETER_PIE_COLORS = [
  '#0D9488', '#F43F5E', '#F59E0B', '#6366F1', '#EC4899', '#10B981',
  '#3B82F6', '#8B5CF6', '#14B8A6',
];

/** Profile Distribution Pie */
const PROFILE_PIE_COLORS = ['#2563EB', '#7C3AED'];

// ─── Tooltip Styles ───────────────────────────────────────────────────────────

const TOOLTIP_WRAPPER_STYLE: React.CSSProperties = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '12px',
  boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05)',
  padding: '0',
  fontSize: '13px',
};

// ─── Custom Tooltip Components ────────────────────────────────────────────────

const ActivityPieTooltip = ({
  active,
  payload,
  total,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; payload?: { name?: string } }>;
  total: number;
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const pct = total > 0 ? (((item.value || 0) / total) * 100).toFixed(1) : '0';
  return (
    <div style={TOOLTIP_WRAPPER_STYLE}>
      <div className="px-4 py-2 border-b border-slate-100">
        <p className="font-semibold text-slate-800 text-sm">{item.name || item.payload?.name}</p>
      </div>
      <div className="px-4 py-3 space-y-1.5">
        <div className="flex items-center justify-between gap-6">
          <span className="text-slate-600">Reports</span>
          <span className="font-bold text-slate-900">{item.value}</span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="text-slate-600">Percentage</span>
          <span className="font-bold text-slate-900">{pct}%</span>
        </div>
      </div>
    </div>
  );
};

const ProfilePieTooltip = ({
  active,
  payload,
  total,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; payload?: { name?: string; followUps?: number } }>;
  total: number;
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const pct = total > 0 ? (((item.value || 0) / total) * 100).toFixed(1) : '0';
  return (
    <div style={TOOLTIP_WRAPPER_STYLE}>
      <div className="px-4 py-2 border-b border-slate-100">
        <p className="font-semibold text-slate-800 text-sm">{item.name || item.payload?.name}</p>
      </div>
      <div className="px-4 py-3 space-y-1.5">
        <div className="flex items-center justify-between gap-6">
          <span className="text-slate-600">Total Profiles</span>
          <span className="font-bold text-slate-900">{item.value}</span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="text-slate-600">Follow-Ups</span>
          <span className="font-bold text-slate-900">{item.payload?.followUps || 0}</span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="text-slate-600">Percentage</span>
          <span className="font-bold text-slate-900">{pct}%</span>
        </div>
      </div>
    </div>
  );
};

// ─── Sub-components ───────────────────────────────────────────────────────────

/** Section heading bar */
const SectionHeading: React.FC<{
  color: string;
  label: string;
  icon: React.ReactNode;
}> = ({ color, label, icon }) => (
  <div className="flex items-center gap-3 mb-6">
    <span className="w-1 h-7 rounded-full" style={{ backgroundColor: color }} />
    <span style={{ color }} className="w-5 h-5 flex-shrink-0">{icon}</span>
    <h2 className="text-xl font-bold text-slate-900">{label}</h2>
  </div>
);

/** Premium chart card */
const ChartCard: React.FC<{
  tag?: string;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
  accentColor?: string;
}> = ({ tag, title, subtitle, children, className = '', accentColor = '#2563EB' }) => (
  <div
    className={`bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all duration-300 p-6 flex flex-col ${className}`}
    style={{ borderTop: `3px solid ${accentColor}` }}
  >
    {(tag || title) && (
      <div className="mb-5">
        {tag && (
          <p className="text-xs uppercase tracking-[0.2em] font-semibold mb-1" style={{ color: accentColor }}>
            {tag}
          </p>
        )}
        {title && <h3 className="text-lg font-bold text-slate-900">{title}</h3>}
        {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
      </div>
    )}
    {children}
  </div>
);

/** Legend row for pie charts */
const LegendRow: React.FC<{
  items: { name: string; value: number; percentage: string }[];
  colors: string[];
}> = ({ items, colors }) => (
  <div className="grid gap-2 mt-4 flex-1">
    {items.map((item, i) => (
      <div key={item.name} className="flex items-center justify-between text-sm gap-3">
        <span className="flex items-center gap-2 text-slate-700 truncate">
          <span
            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
            style={{ backgroundColor: colors[i % colors.length] }}
          />
          <span className="truncate">{item.name}</span>
        </span>
        <span className="flex items-center gap-3 flex-shrink-0">
          <span className="text-slate-400 text-xs">{item.percentage}%</span>
          <span className="text-slate-900 font-semibold w-8 text-right">{item.value}</span>
        </span>
      </div>
    ))}
  </div>
);

/** Empty state */
const EmptyState: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex flex-col items-center justify-center py-10 text-slate-400 flex-1">
    <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center mb-3">
      <Activity className="w-6 h-6 text-slate-300" />
    </div>
    <p className="text-sm">{label}</p>
  </div>
);

// ─── Monthly Target Table ──────────────────────────────────────────────────────

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

type MonthlyRow = {
  month: string;
  monthIndex: number;
  year: number;
  target: number;
  reportsSubmitted: number;
  budgetUtilized: number;
  achievedTarget: number;
  achievementPct: number;
  status: 'achieved' | 'in-progress' | 'pending';
};

function getVisitCost(report: Report): number {
  const raw = report.activityData?.['visitCost'];
  if (raw === undefined || raw === null || raw === '') return 0;
  const parsed = parseFloat(String(raw));
  return isNaN(parsed) ? 0 : parsed;
}

const STORAGE_KEY_INST = 'adminMonthlyTargets_institution';
const STORAGE_KEY_HOSP = 'adminMonthlyTargets_hospital';

function loadTargets(key: string): Record<string, number> {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveTargets(key: string, targets: Record<string, number>) {
  try {
    localStorage.setItem(key, JSON.stringify(targets));
  } catch {
    // ignore
  }
}

function buildMonthlyRows(
  reports: Report[],
  activityFilter: (activity: string) => boolean,
  targets: Record<string, number>
): MonthlyRow[] {
  const today = new Date();
  const rows: MonthlyRow[] = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const monthIndex = d.getMonth();
    const year = d.getFullYear();
    const monthName = MONTHS[monthIndex];
    const rowKey = `${year}-${monthIndex}`;

    const monthReports = reports.filter((r) => {
      const rd = new Date(r.reportDate);
      return (
        rd.getMonth() === monthIndex &&
        rd.getFullYear() === year &&
        activityFilter(r.activity || '')
      );
    });

    const reportsSubmitted = monthReports.length;
    const budgetUtilized = monthReports.reduce((sum, r) => sum + getVisitCost(r), 0);
    const target = targets[rowKey] ?? 10; // default target = 10
    const achievementPct = target > 0 ? Math.round((reportsSubmitted / target) * 100) : 0;
    const achievedTarget = Math.min(reportsSubmitted, target);

    let status: 'achieved' | 'in-progress' | 'pending';
    if (achievementPct >= 100) status = 'achieved';
    else if (achievementPct >= 50) status = 'in-progress';
    else status = 'pending';

    rows.push({
      month: monthName,
      monthIndex,
      year,
      target,
      reportsSubmitted,
      budgetUtilized,
      achievedTarget,
      achievementPct,
      status,
    });
  }

  return rows;
}

// Returns the Tailwind bg class for a given achievement percentage
function getRowBgClass(pct: number): string {
  if (pct < 30) return 'bg-red-100 hover:bg-red-200/70';
  if (pct <= 65) return 'bg-amber-100 hover:bg-amber-200/70';
  return 'bg-emerald-100 hover:bg-emerald-200/70';
}

const TooltipHelp = () => {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative inline-block ml-2 align-middle">
      <button
        onMouseEnter={() => setVisible(true)}
        onMouseLeave={() => setVisible(false)}
        onFocus={() => setVisible(true)}
        onBlur={() => setVisible(false)}
        className="inline-flex items-center justify-center w-5 h-5 text-xs font-bold text-slate-400 hover:text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors duration-150 focus:outline-none cursor-help select-none"
        aria-label="Achievement levels information"
      >
        ?
      </button>
      <div
        className={`absolute z-50 left-6 top-1/2 -translate-y-1/2 ml-2 w-64 p-4 bg-white border border-slate-200 rounded-xl shadow-lg pointer-events-none transition-all duration-200 origin-left select-none ${
          visible
            ? 'opacity-100 scale-100 translate-x-0'
            : 'opacity-0 scale-95 -translate-x-2'
        }`}
      >
        <div className="font-bold text-slate-800 text-sm mb-3 border-b border-slate-100 pb-2">Achievement Performance Levels</div>
        <div className="space-y-2.5 text-xs font-medium text-slate-700">
          <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg bg-red-100 border border-red-200">
            <span>🟥</span>
            <span>Red Row — Below 30%</span>
          </div>
          <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg bg-amber-100 border border-amber-200">
            <span>🟨</span>
            <span>Yellow Row — 30% to 65%</span>
          </div>
          <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg bg-emerald-100 border border-emerald-200">
            <span>🟩</span>
            <span>Green Row — 66% to 100%</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const MonthlyTargetTable: React.FC<{
  rows: MonthlyRow[];
  storageKey: string;
  onTargetChange: (rowKey: string, val: number) => void;
}> = ({ rows, onTargetChange }) => {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const startEdit = (row: MonthlyRow) => {
    setEditingKey(`${row.year}-${row.monthIndex}`);
    setEditValue(String(row.target));
  };

  const commitEdit = (row: MonthlyRow) => {
    const val = parseInt(editValue, 10);
    if (!isNaN(val) && val >= 0) {
      onTargetChange(`${row.year}-${row.monthIndex}`, val);
    }
    setEditingKey(null);
  };

  const cancelEdit = () => setEditingKey(null);

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
      <table className="w-full text-sm border-collapse bg-white">
        <thead>
          <tr className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white h-12">
            <th className="sticky top-0 px-6 py-3.5 text-left font-semibold whitespace-nowrap align-middle">Month</th>
            <th className="sticky top-0 px-6 py-3.5 text-center font-semibold whitespace-nowrap align-middle">Monthly Target</th>
            <th className="sticky top-0 px-6 py-3.5 text-center font-semibold whitespace-nowrap align-middle">Reports Submitted</th>
            <th className="sticky top-0 px-6 py-3.5 text-center font-semibold whitespace-nowrap align-middle">Budget Utilized (₹)</th>
            <th className="sticky top-0 px-6 py-3.5 text-center font-semibold whitespace-nowrap align-middle">Achieved Target</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const rowKey = `${row.year}-${row.monthIndex}`;
            const isEditing = editingKey === rowKey;
            return (
              <tr
                key={rowKey}
                className={`border-b border-slate-200/60 transition-colors duration-150 h-14 ${getRowBgClass(row.achievementPct)}`}
              >
                <td className="px-6 py-4 font-semibold text-slate-800 whitespace-nowrap align-middle">
                  {row.month} {row.year}
                </td>
                <td className="px-6 py-4 text-center align-middle">
                  {isEditing ? (
                    <div className="flex items-center justify-center gap-2">
                      <input
                        type="number"
                        min={0}
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit(row);
                          if (e.key === 'Escape') cancelEdit();
                        }}
                        autoFocus
                        className="w-20 text-center border border-blue-400 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                      />
                      <button
                        onClick={() => commitEdit(row)}
                        className="p-1 text-emerald-600 hover:text-emerald-800 transition-colors"
                      >
                        <Save className="w-4 h-4" />
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="p-1 text-slate-400 hover:text-slate-600 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2 group">
                      <span className="font-semibold text-slate-900">{row.target}</span>
                      <button
                        onClick={() => startEdit(row)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-blue-500 hover:text-blue-700 transition-all"
                        title="Edit target"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 text-center align-middle">
                  <span className={`font-semibold ${row.reportsSubmitted > 0 ? 'text-blue-700' : 'text-slate-400'}`}>
                    {row.reportsSubmitted}
                  </span>
                </td>
                <td className="px-6 py-4 text-center align-middle">
                  <span className={`font-semibold ${row.budgetUtilized > 0 ? 'text-indigo-700' : 'text-slate-400'}`}>
                    {row.budgetUtilized > 0
                      ? `₹${row.budgetUtilized.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
                      : '—'}
                  </span>
                </td>
                <td className="px-6 py-4 text-center align-middle">
                  <span className="font-semibold text-slate-700">{row.achievedTarget} / {row.target}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

// ─── Types ────────────────────────────────────────────────────────────────────

interface AdminAnalyticsChartsProps {
  reports: Report[];
  hospitals: HospitalProfile[];
  institutions: InstitutionProfile[];
}

// ─── Main Component ───────────────────────────────────────────────────────────

export const AdminAnalyticsCharts: React.FC<AdminAnalyticsChartsProps> = ({
  reports,
  hospitals,
  institutions,
}) => {
  const totalReports = reports.length;

  // ── Monthly Target state ───────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<'institution' | 'hospital'>('institution');
  const [instTargets, setInstTargets] = useState<Record<string, number>>({});
  const [hospTargets, setHospTargets] = useState<Record<string, number>>({});

  useEffect(() => {
    setInstTargets(loadTargets(STORAGE_KEY_INST));
    setHospTargets(loadTargets(STORAGE_KEY_HOSP));
  }, []);

  const handleInstTargetChange = (key: string, val: number) => {
    const next = { ...instTargets, [key]: val };
    setInstTargets(next);
    saveTargets(STORAGE_KEY_INST, next);
  };

  const handleHospTargetChange = (key: string, val: number) => {
    const next = { ...hospTargets, [key]: val };
    setHospTargets(next);
    saveTargets(STORAGE_KEY_HOSP, next);
  };

  // ── Activity Distribution ─────────────────────────────────────────────────
  const followUpInst = reports.filter(
    (r) =>
      r.activity === 'Follow up with Institutes' ||
      r.activity === 'Institution Follow-up Visit' ||
      r.activity?.toLowerCase().includes('follow up with institute')
  ).length;

  const followUpHosp = reports.filter(
    (r) =>
      r.activity === 'Follow up with Hospitals' ||
      r.activity === 'Hospital Follow-up Visit' ||
      r.activity?.toLowerCase().includes('follow up with hospital')
  ).length;

  const campaignCount = reports.filter(
    (r) => r.activity?.toLowerCase().includes('campaign')
  ).length;

  const conferenceCount = reports.filter(
    (r) => r.activity?.toLowerCase().includes('conference')
  ).length;

  const activityDistData = [
    { name: 'Follow-up with Institutions', value: followUpInst },
    { name: 'Follow-up with Hospitals', value: followUpHosp },
    { name: 'Campaigns Conducted', value: campaignCount },
    { name: 'Participation in Conferences', value: conferenceCount },
  ].filter((d) => d.value > 0);

  const activityTotal = activityDistData.reduce((s, d) => s + d.value, 0);

  const activityLegendItems = activityDistData.map((d) => ({
    name: d.name,
    value: d.value,
    percentage: activityTotal > 0 ? ((d.value / activityTotal) * 100).toFixed(1) : '0',
  }));

  // ── Marketer Distribution ─────────────────────────────────────────────────
  const marketerMap: Record<string, number> = {};
  reports.forEach((r) => {
    const name = r.marketerName || 'Unknown';
    marketerMap[name] = (marketerMap[name] || 0) + 1;
  });
  const marketerStats = Object.entries(marketerMap)
    .map(([name, value]) => ({
      name,
      value,
      percentage: totalReports > 0 ? ((value / totalReports) * 100).toFixed(1) : '0',
    }))
    .sort((a, b) => b.value - a.value);

  // ── Profile Distribution ──────────────────────────────────────────────────
  const instFollowUps = reports.filter(
    (r) => r.activity === 'Follow up with Institutes' || r.activity === 'Institution Follow-up Visit'
  ).length;
  const hospFollowUps = reports.filter(
    (r) => r.activity === 'Follow up with Hospitals' || r.activity === 'Hospital Follow-up Visit'
  ).length;

  const totalProfilesCount = institutions.length + hospitals.length;
  const profileStats = [
    {
      name: 'Institution Profiles',
      value: institutions.length,
      followUps: instFollowUps,
      percentage:
        totalProfilesCount > 0 ? ((institutions.length / totalProfilesCount) * 100).toFixed(1) : '0',
    },
    {
      name: 'Hospital Profiles',
      value: hospitals.length,
      followUps: hospFollowUps,
      percentage:
        totalProfilesCount > 0 ? ((hospitals.length / totalProfilesCount) * 100).toFixed(1) : '0',
    },
  ];

  // ── Monthly Target rows ────────────────────────────────────────────────────
  const instRows = buildMonthlyRows(
    reports,
    (a) =>
      a === 'Follow up with Institutes' ||
      a === 'Institution Follow-up Visit' ||
      a.toLowerCase().includes('institute') ||
      a.toLowerCase().includes('institution'),
    instTargets
  );

  const hospRows = buildMonthlyRows(
    reports,
    (a) =>
      a === 'Follow up with Hospitals' ||
      a === 'Hospital Follow-up Visit' ||
      a.toLowerCase().includes('hospital'),
    hospTargets
  );

  const hasMData = marketerStats.length > 0;
  const hasActivityData = activityDistData.length > 0;
  const hasProfileData = profileStats.some((s) => s.value > 0);

  return (
    <div className="space-y-10">

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 1: THREE PRIMARY ANALYTICS CHARTS
      ═══════════════════════════════════════════════════════════════════ */}
      <section>
        <SectionHeading
          color="#2563EB"
          label="Activity Analytics"
          icon={<Activity className="w-5 h-5" />}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* Chart 1: Activity Distribution Pie */}
          <ChartCard
            tag="Activity Distribution"
            title="Report Activity Breakdown"
            subtitle="Distribution across key activity types"
            accentColor="#2563EB"
          >
            {hasActivityData ? (
              <>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={activityDistData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={88}
                        paddingAngle={3}
                        stroke="transparent"
                        animationBegin={0}
                        animationDuration={800}
                      >
                        {activityDistData.map((_, i) => (
                          <Cell key={i} fill={ACTIVITY_PIE_COLORS[i % ACTIVITY_PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={(props) => (
                          <ActivityPieTooltip
                            active={props.active}
                            payload={props.payload as Array<{ name?: string; value?: number; payload?: { name?: string } }>}
                            total={activityTotal}
                          />
                        )}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <LegendRow items={activityLegendItems} colors={ACTIVITY_PIE_COLORS} />
              </>
            ) : (
              <EmptyState label="No activity data yet" />
            )}
          </ChartCard>

          {/* Chart 2: Reports by Marketers */}
          <ChartCard
            tag="Marketer Contribution"
            title="Reports by Marketers"
            subtitle="Percentage of total reports per marketer"
            accentColor="#0D9488"
          >
            {hasMData ? (
              <>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={marketerStats}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={88}
                        paddingAngle={3}
                        stroke="transparent"
                        animationBegin={0}
                        animationDuration={800}
                      >
                        {marketerStats.map((_, i) => (
                          <Cell key={i} fill={MARKETER_PIE_COLORS[i % MARKETER_PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={(props) => (
                          <ActivityPieTooltip
                            active={props.active}
                            payload={props.payload as Array<{ name?: string; value?: number; payload?: { name?: string } }>}
                            total={totalReports}
                          />
                        )}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <LegendRow items={marketerStats} colors={MARKETER_PIE_COLORS} />
              </>
            ) : (
              <EmptyState label="No marketer data yet" />
            )}
          </ChartCard>

          {/* Chart 3: Reports by Profiles */}
          <ChartCard
            tag="Profile Distribution"
            title="Reports by Profiles"
            subtitle="Profile categories and follow-up activities"
            accentColor="#7C3AED"
          >
            {hasProfileData ? (
              <>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={profileStats}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={88}
                        paddingAngle={3}
                        stroke="transparent"
                        animationBegin={0}
                        animationDuration={800}
                      >
                        {profileStats.map((_, i) => (
                          <Cell key={i} fill={PROFILE_PIE_COLORS[i % PROFILE_PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={(props) => (
                          <ProfilePieTooltip
                            active={props.active}
                            payload={props.payload as any}
                            total={totalProfilesCount}
                          />
                        )}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <LegendRow items={profileStats} colors={PROFILE_PIE_COLORS} />
              </>
            ) : (
              <EmptyState label="No profile data yet" />
            )}
          </ChartCard>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 3: MONTHLY TARGET TABLES
      ═══════════════════════════════════════════════════════════════════ */}
      <section>
        <SectionHeading
          color="#4F46E5"
          label="Monthly Target Tracking"
          icon={<Users className="w-5 h-5" />}
        />

        {/* Tab Bar */}
        <div className="flex gap-1 p-1 bg-slate-100 rounded-xl w-fit mb-6">
          <button
            id="monthly-tab-institution"
            onClick={() => setActiveTab('institution')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
              activeTab === 'institution'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Building2 className="w-4 h-4" />
            Institution
          </button>
          <button
            id="monthly-tab-hospital"
            onClick={() => setActiveTab('hospital')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
              activeTab === 'hospital'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Stethoscope className="w-4 h-4" />
            Hospital
          </button>
        </div>

        {/* Hint */}
        <p className="text-xs text-slate-400 mb-4 flex items-center gap-1">
          <Edit3 className="w-3 h-3" />
          Hover over the <strong>Monthly Target</strong> column to edit values.
          <ChevronRight className="w-3 h-3 mx-1" />
          All other columns update automatically from submitted reports.
        </p>

        {/* Table with smooth tab switch */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <div className="flex items-center">
                <h3 className="font-bold text-slate-900">
                  {activeTab === 'institution' ? 'Institution Follow-up Targets' : 'Hospital Follow-up Targets'}
                </h3>
                <TooltipHelp />
              </div>
              <p className="text-sm text-slate-500 mt-0.5">Last 6 months · Click target value to edit</p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-semibold border border-blue-100">
              {activeTab === 'institution' ? <Building2 className="w-3.5 h-3.5" /> : <Stethoscope className="w-3.5 h-3.5" />}
              {activeTab === 'institution' ? 'Institutions' : 'Hospitals'}
            </span>
          </div>
          <div className="p-6">
            {activeTab === 'institution' ? (
              <MonthlyTargetTable
                rows={instRows}
                storageKey={STORAGE_KEY_INST}
                onTargetChange={handleInstTargetChange}
              />
            ) : (
              <MonthlyTargetTable
                rows={hospRows}
                storageKey={STORAGE_KEY_HOSP}
                onTargetChange={handleHospTargetChange}
              />
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
