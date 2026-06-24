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

const COLORS = ['#A87B4B', '#C1A277', '#F1E3D2', '#8B6244', '#D8BFA6', '#6A4B33'];

export const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({
  activityDistribution,
  monthlyCounts,
  activityTotals,
}) => {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,0.7fr)]">
      <div className="bg-white rounded-3xl border border-amber-200 shadow-sm p-6">
        <div className="flex flex-col gap-2 mb-6">
          <p className="text-sm uppercase tracking-[0.24em] text-amber-800 font-semibold">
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
                  background: '#fff7ed',
                  borderColor: '#e9d8c4',
                  color: '#3c2f20',
                }}
              />
            </PieChart>
          </ResponsiveContainer>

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
        </div>
      </div>

      <div className="space-y-6">
        <div className="bg-white rounded-3xl border border-amber-200 shadow-sm p-6">
          <div className="mb-6">
            <p className="text-sm uppercase tracking-[0.24em] text-amber-800 font-semibold">
              Monthly Trend
            </p>
            <h2 className="text-2xl font-semibold text-slate-900">Monthly Activity Count</h2>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyCounts} margin={{ top: 0, right: 0, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f2e6d4" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} stroke="#7c634b" />
                <YAxis tickLine={false} axisLine={false} stroke="#7c634b" />
                <Tooltip
                  contentStyle={{
                    background: '#fff7ed',
                    borderColor: '#e9d8c4',
                    color: '#3c2f20',
                  }}
                />
                <Legend verticalAlign="top" height={36} />
                <Bar dataKey="count" fill="#A87B4B" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-amber-200 shadow-sm p-6">
          <div className="mb-6">
            <p className="text-sm uppercase tracking-[0.24em] text-amber-800 font-semibold">
              Activity Totals
            </p>
            <h2 className="text-2xl font-semibold text-slate-900">Reports by Category</h2>
          </div>
          <div className="space-y-4">
            {activityTotals.map((item) => (
              <div
                key={item.activity}
                className="flex items-center justify-between rounded-3xl border border-amber-100 bg-amber-50 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">{item.activity}</p>
                  <p className="text-xs text-slate-500">{item.total} reports</p>
                </div>
                <span className="text-amber-900 font-semibold">{item.total}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
