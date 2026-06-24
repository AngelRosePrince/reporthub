'use client';

/**
 * AdminAnalyticsCharts Component
 * 4-section organisation-wide analytics for the Admin Dashboard:
 *   Section 1 – Profile Analytics
 *   Section 2 – Follow Up Analytics
 *   Section 3 – Activity Analytics
 *   Section 4 – Report Analytics
 */

import React from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Bar,
  LineChart,
  Line,
} from 'recharts';
import { Trophy, Clock, Activity, Building, HeartPulse, FileText, Users } from 'lucide-react';
import { Report, HospitalProfile, InstitutionProfile } from '@/types';
import { formatDate } from '@/utils/helpers';

// ─── Palette ────────────────────────────────────────────────────────────────
const PALETTE = [
  '#A87B4B', '#C1A277', '#6A4B33', '#8B6244',
  '#D4A574', '#5C3D2E', '#E8C99A', '#7A5533',
];

const ROSE_PALETTE = ['#F43F5E', '#FB7185', '#FDA4AF', '#FDE8EC'];
const BLUE_PALETTE = ['#3B82F6', '#60A5FA', '#93C5FD', '#DBEAFE'];

// ─── Tooltip style ───────────────────────────────────────────────────────────
const tooltipStyle = {
  background: '#fff7ed',
  borderColor: '#e9d8c4',
  color: '#3c2f20',
  borderRadius: '12px',
  fontSize: '13px',
};

// ─── Month formatter ─────────────────────────────────────────────────────────
function formatMonth(date: Date) {
  return date.toLocaleString('default', { month: 'short', year: 'numeric' });
}

// ─── Types ───────────────────────────────────────────────────────────────────
interface AdminAnalyticsChartsProps {
  reports: Report[];
  hospitals: HospitalProfile[];
  institutions: InstitutionProfile[];
}

// ─── Sub-components ──────────────────────────────────────────────────────────

/** Section heading bar */
const SectionHeading: React.FC<{
  color: string;
  label: string;
  icon: React.ReactNode;
}> = ({ color, label, icon }) => (
  <div className="flex items-center gap-3 mb-5">
    <span className="w-1 h-6 rounded" style={{ backgroundColor: color }} />
    <span style={{ color }} className="w-5 h-5">{icon}</span>
    <h2 className="text-lg font-bold text-[#3f2d1f]">{label}</h2>
  </div>
);

/** White card with optional tag+title */
const Card: React.FC<{
  tag?: string;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ tag, title, subtitle, children, className = '' }) => (
  <div className={`bg-white rounded-3xl border border-amber-200 shadow-sm p-6 ${className}`}>
    {(tag || title) && (
      <div className="mb-5">
        {tag && (
          <p className="text-xs uppercase tracking-[0.22em] text-amber-800 font-semibold mb-1">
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

/** Stat mini-card */
const MiniStat: React.FC<{
  label: string;
  value: number | string;
  color: string;
  icon: React.ReactNode;
}> = ({ label, value, color, icon }) => (
  <div
    className="rounded-2xl p-4 flex items-center gap-3"
    style={{ backgroundColor: `${color}14`, border: `1px solid ${color}33` }}
  >
    <div
      className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
      style={{ backgroundColor: `${color}22`, color }}
    >
      {icon}
    </div>
    <div>
      <p className="text-2xl font-bold" style={{ color }}>
        {value}
      </p>
      <p className="text-xs text-slate-500 mt-0.5">{label}</p>
    </div>
  </div>
);

/** Legend row */
const LegendRow: React.FC<{
  items: { name: string; value: number; percentage: string }[];
  colors: string[];
}> = ({ items, colors }) => (
  <div className="grid gap-2 mt-4">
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
  <div className="flex flex-col items-center justify-center py-12 text-slate-400">
    <div className="w-12 h-12 rounded-full bg-amber-50 flex items-center justify-center mb-3">
      <Activity className="w-6 h-6 text-amber-300" />
    </div>
    <p className="text-sm">{label}</p>
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────
export const AdminAnalyticsCharts: React.FC<AdminAnalyticsChartsProps> = ({
  reports,
  hospitals,
  institutions,
}) => {
  const totalReports = reports.length;
  const totalHospitals = hospitals.length;
  const totalInstitutions = institutions.length;
  const totalProfiles = totalHospitals + totalInstitutions;

  // ── Section 1: Profile Analytics ──────────────────────────────────────────
  const profileTypeData = [
    { name: 'Hospitals', value: totalHospitals },
    { name: 'Institutions', value: totalInstitutions },
  ];

  // Profile growth (by createdAt month — last 6 months)
  const today = new Date();
  const profileMonths: { name: string; hospitals: number; institutions: number }[] = Array.from(
    { length: 6 },
    (_, i) => {
      const month = new Date(today.getFullYear(), today.getMonth() - (5 - i), 1);
      return { name: formatMonth(month), hospitals: 0, institutions: 0 };
    }
  );

  hospitals.forEach((h) => {
    const label = formatMonth(new Date(h.createdAt));
    const entry = profileMonths.find((m) => m.name === label);
    if (entry) entry.hospitals += 1;
  });
  institutions.forEach((inst) => {
    const label = formatMonth(new Date(inst.createdAt));
    const entry = profileMonths.find((m) => m.name === label);
    if (entry) entry.institutions += 1;
  });

  // ── Section 2: Follow Up Analytics ────────────────────────────────────────
  const followUpReports = reports.filter(
    (r) =>
      r.activity?.includes('Follow up') ||
      r.activity?.includes('Hospitals') ||
      r.activity?.includes('Institutes')
  );
  const hospitalFollowUps = followUpReports.filter(
    (r) => r.activity?.includes('Hospital') || r.activity?.includes('Hospitals')
  );
  const instituteFollowUps = followUpReports.filter(
    (r) =>
      r.activity?.includes('Institute') ||
      r.activity?.includes('Institutes') ||
      (r.activity?.includes('Follow up') && !r.activity?.includes('Hospital'))
  );

  const followUpByMarketer: Record<string, { hospital: number; institute: number }> = {};
  hospitalFollowUps.forEach((r) => {
    const name = r.marketerName || 'Unknown';
    if (!followUpByMarketer[name]) followUpByMarketer[name] = { hospital: 0, institute: 0 };
    followUpByMarketer[name].hospital += 1;
  });
  instituteFollowUps.forEach((r) => {
    const name = r.marketerName || 'Unknown';
    if (!followUpByMarketer[name]) followUpByMarketer[name] = { hospital: 0, institute: 0 };
    followUpByMarketer[name].institute += 1;
  });
  const followUpBarData = Object.entries(followUpByMarketer)
    .map(([name, counts]) => ({ name, ...counts }))
    .sort((a, b) => b.hospital + b.institute - (a.hospital + a.institute))
    .slice(0, 8);

  // ── Section 3: Activity Analytics ─────────────────────────────────────────
  const campaignReports = reports.filter(
    (r) => r.activity?.includes('Campaign') || r.activity === 'Campaigns conducted'
  );
  const conferenceReports = reports.filter(
    (r) => r.activity?.includes('Conference') || r.activity?.includes('conferences')
  );

  // Campaign by marketer
  const campaignMap: Record<string, number> = {};
  campaignReports.forEach((r) => {
    const name = r.marketerName || 'Unknown';
    campaignMap[name] = (campaignMap[name] || 0) + 1;
  });
  const campaignBarData = Object.entries(campaignMap)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  // Conference by marketer
  const conferenceMap: Record<string, number> = {};
  conferenceReports.forEach((r) => {
    const name = r.marketerName || 'Unknown';
    conferenceMap[name] = (conferenceMap[name] || 0) + 1;
  });
  const conferenceBarData = Object.entries(conferenceMap)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  // ── Section 4: Report Analytics ───────────────────────────────────────────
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

  const activityMap: Record<string, number> = {};
  reports.forEach((r) => {
    const act = r.activity || 'Unknown';
    activityMap[act] = (activityMap[act] || 0) + 1;
  });
  const activityStats = Object.entries(activityMap)
    .map(([name, value]) => ({
      name,
      value,
      percentage: totalReports > 0 ? ((value / totalReports) * 100).toFixed(1) : '0',
    }))
    .sort((a, b) => b.value - a.value);

  // Monthly trend (last 6 months)
  const monthlyCounts = Array.from({ length: 6 }, (_, i) => {
    const month = new Date(today.getFullYear(), today.getMonth() - (5 - i), 1);
    return { name: formatMonth(month), count: 0 };
  });
  reports.forEach((r) => {
    const label = formatMonth(new Date(r.reportDate));
    const entry = monthlyCounts.find((m) => m.name === label);
    if (entry) entry.count += 1;
  });

  // Top marketers
  const topMarketers = marketerStats.slice(0, 5);

  // Recent reports
  const recentReports = [...reports]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 8);

  const hasMData = marketerStats.length > 0;
  const hasAData = activityStats.length > 0;
  const hasFollowUp = followUpBarData.length > 0;
  const hasCampaign = campaignBarData.length > 0;
  const hasConference = conferenceBarData.length > 0;

  return (
    <div className="space-y-12">

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 1: PROFILE ANALYTICS
      ═══════════════════════════════════════════════════════════════════ */}
      <section>
        <SectionHeading
          color="#3B82F6"
          label="Profile Analytics"
          icon={<Building className="w-5 h-5" />}
        />

        {/* Mini-stat row */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
          <MiniStat
            label="Total Profiles"
            value={totalProfiles}
            color="#6366F1"
            icon={<Building className="w-5 h-5" />}
          />
          <MiniStat
            label="Hospital Profiles"
            value={totalHospitals}
            color="#F43F5E"
            icon={<HeartPulse className="w-5 h-5" />}
          />
          <MiniStat
            label="Institution Profiles"
            value={totalInstitutions}
            color="#3B82F6"
            icon={<Building className="w-5 h-5" />}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Donut: profile type split */}
          <Card tag="Distribution" title="Profile Type Split" subtitle="Hospital vs Institution breakdown">
            {totalProfiles > 0 ? (
              <>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={profileTypeData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={4}
                        stroke="transparent"
                      >
                        <Cell fill="#F43F5E" />
                        <Cell fill="#3B82F6" />
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v} profiles`, '']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex justify-center gap-8 mt-3">
                  <span className="flex items-center gap-2 text-sm text-slate-700">
                    <span className="w-3 h-3 rounded-full bg-rose-500" />
                    Hospitals ({totalHospitals})
                  </span>
                  <span className="flex items-center gap-2 text-sm text-slate-700">
                    <span className="w-3 h-3 rounded-full bg-blue-500" />
                    Institutions ({totalInstitutions})
                  </span>
                </div>
              </>
            ) : (
              <EmptyState label="No profiles yet" />
            )}
          </Card>

          {/* Bar: profile growth over 6 months */}
          <Card tag="Growth" title="Profile Growth (6 Months)" subtitle="New profiles added per month">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={profileMonths} margin={{ top: 8, right: 8, left: -20, bottom: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f2e6d4" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                    stroke="#7c634b"
                    angle={-35}
                    textAnchor="end"
                    interval={0}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    stroke="#7c634b"
                    allowDecimals={false}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(v: number, name: string) => [v, name === 'hospitals' ? 'Hospitals' : 'Institutions']}
                  />
                  <Bar dataKey="hospitals" name="Hospitals" fill="#F43F5E" radius={[6, 6, 0, 0]} stackId="a" />
                  <Bar dataKey="institutions" name="Institutions" fill="#3B82F6" radius={[6, 6, 0, 0]} stackId="a" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 2: FOLLOW UP ANALYTICS
      ═══════════════════════════════════════════════════════════════════ */}
      <section>
        <SectionHeading
          color="#A87B4B"
          label="Follow Up Analytics"
          icon={<Users className="w-5 h-5" />}
        />

        {/* Mini-stat row */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
          <MiniStat
            label="Total Follow Ups"
            value={followUpReports.length}
            color="#A87B4B"
            icon={<FileText className="w-5 h-5" />}
          />
          <MiniStat
            label="Hospital Follow Ups"
            value={hospitalFollowUps.length}
            color="#F43F5E"
            icon={<HeartPulse className="w-5 h-5" />}
          />
          <MiniStat
            label="Institute Follow Ups"
            value={instituteFollowUps.length}
            color="#3B82F6"
            icon={<Building className="w-5 h-5" />}
          />
        </div>

        {hasFollowUp ? (
          <Card tag="Breakdown" title="Follow Ups by Marketer" subtitle="Hospital and institute follow up comparison per marketer">
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={followUpBarData} margin={{ top: 8, right: 8, left: -20, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f2e6d4" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                    stroke="#7c634b"
                    angle={-35}
                    textAnchor="end"
                    interval={0}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    stroke="#7c634b"
                    allowDecimals={false}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(v: number, name: string) => [
                      `${v} visits`,
                      name === 'hospital' ? 'Hospital Follow Ups' : 'Institute Follow Ups',
                    ]}
                  />
                  <Bar dataKey="hospital" name="Hospital" fill="#F43F5E" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="institute" name="Institute" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        ) : (
          <Card>
            <EmptyState label="No follow up data yet" />
          </Card>
        )}
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 3: ACTIVITY ANALYTICS
      ═══════════════════════════════════════════════════════════════════ */}
      <section>
        <SectionHeading
          color="#8B6244"
          label="Activity Analytics"
          icon={<Activity className="w-5 h-5" />}
        />

        {/* Mini-stat row */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <MiniStat
            label="Campaigns Conducted"
            value={campaignReports.length}
            color="#D97706"
            icon={<Activity className="w-5 h-5" />}
          />
          <MiniStat
            label="Conference Participations"
            value={conferenceReports.length}
            color="#7C3AED"
            icon={<Users className="w-5 h-5" />}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Campaigns by marketer */}
          <Card tag="Campaigns" title="Campaigns Conducted" subtitle="Reports per marketer for campaign activities">
            {hasCampaign ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={campaignBarData} margin={{ top: 8, right: 8, left: -20, bottom: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f2e6d4" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tickLine={false}
                      axisLine={false}
                      stroke="#7c634b"
                      angle={-35}
                      textAnchor="end"
                      interval={0}
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      stroke="#7c634b"
                      allowDecimals={false}
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v} campaigns`, 'Campaigns']} />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]} name="Campaigns">
                      {campaignBarData.map((_, i) => (
                        <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState label="No campaign data yet" />
            )}
          </Card>

          {/* Conferences by marketer */}
          <Card tag="Conferences" title="Conference Participations" subtitle="Reports per marketer for conference activities">
            {hasConference ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={conferenceBarData} margin={{ top: 8, right: 8, left: -20, bottom: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f2e6d4" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tickLine={false}
                      axisLine={false}
                      stroke="#7c634b"
                      angle={-35}
                      textAnchor="end"
                      interval={0}
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      stroke="#7c634b"
                      allowDecimals={false}
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(v: number) => [`${v} conferences`, 'Conferences']}
                    />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]} name="Conferences">
                      {conferenceBarData.map((_, i) => (
                        <Cell key={i} fill={['#7C3AED', '#A78BFA', '#C4B5FD', '#6D28D9', '#8B5CF6', '#5B21B6'][i % 6]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState label="No conference data yet" />
            )}
          </Card>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 4: REPORT ANALYTICS
      ═══════════════════════════════════════════════════════════════════ */}
      <section>
        <SectionHeading
          color="#6A4B33"
          label="Report Analytics"
          icon={<FileText className="w-5 h-5" />}
        />

        {/* Row 1: Marketer distribution + Activity breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Pie: marketer contribution */}
          <Card tag="Distribution" title="Marketer Contribution" subtitle="Percentage of total reports per marketer">
            {hasMData ? (
              <>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={marketerStats}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={3}
                        stroke="transparent"
                      >
                        {marketerStats.map((_, i) => (
                          <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v} reports`, '']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <LegendRow items={marketerStats} colors={PALETTE} />
              </>
            ) : (
              <EmptyState label="No marketer data yet" />
            )}
          </Card>

          {/* Pie: activity type share */}
          <Card tag="Breakdown" title="Activity Type Share" subtitle="Reports distributed across activity categories">
            {hasAData ? (
              <>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={activityStats}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={3}
                        stroke="transparent"
                      >
                        {activityStats.map((_, i) => (
                          <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v} reports`, '']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <LegendRow items={activityStats} colors={PALETTE} />
              </>
            ) : (
              <EmptyState label="No activity data yet" />
            )}
          </Card>
        </div>

        {/* Row 2: Monthly trend (full width) */}
        <Card tag="Trend" title="Monthly Report Submissions" subtitle="Organisation-wide report activity over the last 6 months" className="mb-6">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyCounts} margin={{ top: 8, right: 24, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f2e6d4" />
                <XAxis
                  dataKey="name"
                  tickLine={false}
                  axisLine={false}
                  stroke="#7c634b"
                  tick={{ fontSize: 12 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  stroke="#7c634b"
                  allowDecimals={false}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v: number) => [`${v} reports`, 'Reports']}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#A87B4B"
                  strokeWidth={3}
                  dot={{ r: 5, fill: '#A87B4B', strokeWidth: 0 }}
                  activeDot={{ r: 7, fill: '#6A4B33' }}
                  name="Reports"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Row 3: Top Performers + Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top marketers */}
          <Card tag="Leaderboard" title="Top 5 Marketers" subtitle="Ranked by total report submissions">
            {topMarketers.length > 0 ? (
              <div className="space-y-3">
                {topMarketers.map((marketer, i) => (
                  <div
                    key={marketer.name}
                    className="flex items-center gap-3 p-3 rounded-2xl border border-amber-100 bg-amber-50 hover:bg-amber-100 transition-colors"
                  >
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold"
                      style={{
                        backgroundColor:
                          i === 0 ? '#F59E0B' : i === 1 ? '#D1D5DB' : i === 2 ? '#D97706' : '#E5E7EB',
                        color: i <= 2 ? '#fff' : '#6B7280',
                      }}
                    >
                      {i === 0 ? <Trophy className="w-4 h-4" /> : i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{marketer.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex-1 h-1.5 bg-amber-200 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${marketer.percentage}%`,
                              backgroundColor: PALETTE[i % PALETTE.length],
                            }}
                          />
                        </div>
                        <span className="text-xs text-slate-400 flex-shrink-0">{marketer.percentage}%</span>
                      </div>
                    </div>
                    <div className="flex-shrink-0 text-right">
                      <p className="text-lg font-bold text-[#6f4e37]">{marketer.value}</p>
                      <p className="text-xs text-slate-400">reports</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState label="No marketer data yet" />
            )}
          </Card>

          {/* Recent submissions */}
          <Card tag="Latest Reports" title="Recent Submissions" subtitle="Most recent report submissions across the organisation">
            {recentReports.length > 0 ? (
              <div className="space-y-2.5">
                {recentReports.map((report) => (
                  <div
                    key={report.id}
                    className="flex items-start gap-3 p-3 rounded-2xl border border-amber-100 bg-amber-50 hover:bg-amber-100 transition-colors"
                  >
                    <div className="mt-0.5 flex-shrink-0">
                      <Activity className="w-4 h-4 text-amber-700" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {report.activity || 'Report'}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">{report.marketerName}</p>
                    </div>
                    <div className="flex-shrink-0 text-right">
                      <div className="flex items-center gap-1 text-slate-400">
                        <Clock className="w-3 h-3" />
                        <span className="text-xs">
                          {formatDate(new Date(report.reportDate))}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState label="No recent reports" />
            )}
          </Card>
        </div>
      </section>
    </div>
  );
};
