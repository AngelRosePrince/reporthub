'use client';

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
  Legend,
} from 'recharts';
import { FileText, Clock } from 'lucide-react';
import Link from 'next/link';

interface ActivityDistributionItem {
  name: string;
  value: number;
}

interface MonthlyCountItem {
  name: string;
  count: number;
}

interface ActivityTotalsItem {
  activity: string;
  total: number;
}

interface AnalyticsChartsProps {
  activityDistribution: ActivityDistributionItem[];
  monthlyCounts: MonthlyCountItem[];
  activityTotals: ActivityTotalsItem[];
}

const COLORS = ['#2563EB', '#7C3AED', '#0D9488', '#F59E0B', '#F43F5E', '#10B981'];

export const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({
  activityDistribution,
  monthlyCounts,
  activityTotals,
}) => {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,0.7fr)]">
      {/* Left Column */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-col gap-2 mb-6">
          <p className="text-sm uppercase tracking-[0.24em] text-blue-700 font-semibold">
            Activity Distribution
          </p>
          <h2 className="text-2xl font-semibold text-slate-900">
            Reports by Activity Type
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl">
            A quick breakdown of how your organization is spending time across core activity categories.
          </p>
        </div>

        <div className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={activityDistribution}
                dataKey="value"
                nameKey="name"
                innerRadius={68}
                outerRadius={110}
                paddingAngle={4}
                stroke="transparent"
              >
                {activityDistribution.map((entry, index) => (
                  <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: '#ffffff',
                  borderColor: '#e2e8f0',
                  color: '#1e293b',
                  borderRadius: '12px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="grid gap-2 mt-6">
          {activityDistribution.map((item) => (
            <div key={item.name} className="flex items-center justify-between text-sm gap-4">
              <span className="flex items-center gap-2 text-slate-700">
                <span
                  className="w-3 h-3 rounded-full"
                  style={{
                    backgroundColor:
                      COLORS[activityDistribution.indexOf(item) % COLORS.length],
                  }}
                />
                {item.name}
              </span>
              <span className="text-slate-900 font-semibold">{item.value}</span>
            </div>
          ))}
        </div>

        {/* Quick Action Cards Repositioned */}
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

      {/* Right Column */}
      <div className="space-y-6">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
          <div className="mb-6">
            <p className="text-sm uppercase tracking-[0.24em] text-blue-700 font-semibold">
              Monthly Trend
            </p>
            <h2 className="text-2xl font-semibold text-slate-900">Monthly Activity Count</h2>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyCounts} margin={{ top: 0, right: 0, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} stroke="#94a3b8" />
                <YAxis tickLine={false} axisLine={false} stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    background: '#ffffff',
                    borderColor: '#e2e8f0',
                    color: '#1e293b',
                    borderRadius: '12px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  }}
                />
                <Legend verticalAlign="top" height={36} />
                <Bar dataKey="count" fill="#3B82F6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
          <div className="mb-6">
            <p className="text-sm uppercase tracking-[0.24em] text-blue-700 font-semibold">
              Activity Totals
            </p>
            <h2 className="text-2xl font-semibold text-slate-900">Reports by Category</h2>
          </div>
          <div className="space-y-4">
            {activityTotals.map((item) => (
              <div
                key={item.activity}
                className="flex items-center justify-between rounded-3xl border border-slate-100 bg-slate-50 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">{item.activity}</p>
                  <p className="text-xs text-slate-500">{item.total} reports</p>
                </div>
                <span className="text-blue-700 font-semibold">{item.total}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
