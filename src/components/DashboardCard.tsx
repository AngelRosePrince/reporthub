/**
 * Dashboard Card Component
 * Displays statistics on dashboard
 */

'use client';

import React from 'react';

interface DashboardCardProps {
  title: string;
  value: number | string;
  icon?: React.ReactNode;
  bgColor?: string;
  textColor?: string;
  description?: string;
}

export const DashboardCard: React.FC<DashboardCardProps> = ({
  title,
  value,
  icon,
  bgColor = 'bg-white',
  textColor = 'text-amber-900',
  description,
}) => {
  return (
    <div className={`${bgColor} rounded-3xl p-6 shadow-sm border border-slate-200 transition-all duration-300 hover:shadow-lg hover:-translate-y-1 h-full flex flex-col justify-center`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1 truncate">{title}</p>
          <p 
            className={`font-bold ${textColor} truncate`} 
            style={{ fontSize: 'clamp(1.25rem, 2vw + 1rem, 1.875rem)' }}
            title={String(value)}
          >
            {value}
          </p>
          {description && <p className="text-xs text-slate-400 mt-2 truncate">{description}</p>}
        </div>
        {icon && (
          <div className={`flex-shrink-0 p-3 bg-slate-50 rounded-xl ${textColor} shadow-sm border border-slate-100`}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
};
