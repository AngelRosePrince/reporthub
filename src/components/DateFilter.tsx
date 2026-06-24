/**
 * Date Filter Component
 * Allows filtering reports by date range
 */

'use client';

import React, { useState } from 'react';
import { Calendar } from 'lucide-react';
import { formatDate } from '@/utils/helpers';

interface DateFilterProps {
  onFilter: (startDate: Date | null, endDate: Date | null) => void;
  onRangeChange?: (range: 'today' | 'week' | 'month' | 'custom' | null) => void;
}

export const DateFilter: React.FC<DateFilterProps> = ({ onFilter, onRangeChange }) => {
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [range, setRange] = useState<'today' | 'week' | 'month' | 'custom' | null>(null);

  const handleRangeSelect = (selectedRange: 'today' | 'week' | 'month') => {
    const now = new Date();
    let start = new Date();

    switch (selectedRange) {
      case 'today':
        start.setHours(0, 0, 0, 0);
        break;
      case 'week':
        start.setDate(now.getDate() - now.getDay());
        start.setHours(0, 0, 0, 0);
        break;
      case 'month':
        start.setDate(1);
        start.setHours(0, 0, 0, 0);
        break;
    }

    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(now.toISOString().split('T')[0]);
    setRange(selectedRange);
    onRangeChange?.(selectedRange);
    onFilter(start, now);
  };

  const handleCustomDates = () => {
    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;

    if (start && end) {
      onFilter(start, end);
      setRange('custom');
      onRangeChange?.('custom');
    }
  };

  const handleClear = () => {
    setStartDate('');
    setEndDate('');
    setRange(null);
    onRangeChange?.(null);
    onFilter(null, null);
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Calendar className="w-5 h-5 text-gray-600" />
        <h3 className="font-semibold text-gray-900">Filter by Date</h3>
      </div>

      {/* Quick Filters */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => handleRangeSelect('today')}
          className={`px-3 py-1 rounded-full text-sm font-medium transition ${
            range === 'today'
              ? 'bg-[#eedcc7] text-[#6f4e37]'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Today
        </button>
        <button
          onClick={() => handleRangeSelect('week')}
          className={`px-3 py-1 rounded-full text-sm font-medium transition ${
            range === 'week'
              ? 'bg-[#eedcc7] text-[#6f4e37]'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          This Week
        </button>
        <button
          onClick={() => handleRangeSelect('month')}
          className={`px-3 py-1 rounded-full text-sm font-medium transition ${
            range === 'month'
              ? 'bg-[#eedcc7] text-[#6f4e37]'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          This Month
        </button>
      </div>

      {/* Custom Date Range */}
      <div className="border-t border-gray-200 pt-4">
        <p className="text-sm font-medium text-[#5f4a3b] mb-3">Custom Range</p>
        <div className="flex flex-wrap gap-2 items-end">
          <div className="flex-1 min-w-[220px]">
            <label className="block text-xs text-[#5f4a3b] mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 border border-[#d6b88c] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#a67b5b]"
            />
          </div>
          <div className="flex-1 min-w-[220px]">
            <label className="block text-xs text-[#5f4a3b] mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 border border-[#d6b88c] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#a67b5b]"
            />
          </div>
          <button
            onClick={handleCustomDates}
            className="px-4 py-2 bg-[#a67b5b] text-white rounded-lg text-sm font-medium hover:bg-[#8b6244] transition"
          >
            Apply
          </button>
          <button
            onClick={handleClear}
            className="px-4 py-2 border border-[#d6b88c] text-[#6f4e37] rounded-lg text-sm font-medium hover:bg-[#f0e6d5] transition"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Active Filter Display */}
      {range && (
        <div className="bg-[#f7efe0] border border-[#d6b88c] rounded-lg p-3">
          <div className="text-sm">
            <p className="text-[#5f4a3b]">
              Active Filter:{' '}
              <span className="font-semibold text-[#6f4e37]">
                {startDate && endDate ? `${formatDate(startDate)} - ${formatDate(endDate)}` : 'Custom'}
              </span>
            </p>
            <button
              onClick={handleClear}
              className="text-[#6f4e37] hover:text-[#3f2d1f] text-xs mt-2 font-medium"
            >
              Clear Filter
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
