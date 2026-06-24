/**
 * Marketer Reports Page
 * View all your own reports — card carousel layout matching admin design
 */

'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { getMarketerReports } from '@/lib/firestore';
import { useAuth } from '@/hooks/useAuth';
import { Report, User } from '@/types';
import { formatDate } from '@/utils/helpers';
import { ArrowLeft, ArrowRight, FileText, Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function MarketerReportsPage() {
  const { user } = useAuth();
  const router = useRouter();

  const [reports, setReports] = useState<Report[]>([]);
  const [filteredReports, setFilteredReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Live search keyword
  const [keyword, setKeyword] = useState<string>('');

  // Draft filters (UI)
  const [draftActivityType, setDraftActivityType] = useState<string>('');
  const [draftDateFrom, setDraftDateFrom] = useState<string>('');
  const [draftDateTo, setDraftDateTo] = useState<string>('');

  // Applied filters (Logic)
  const [appliedActivityType, setAppliedActivityType] = useState<string>('');
  const [appliedDateFrom, setAppliedDateFrom] = useState<string>('');
  const [appliedDateTo, setAppliedDateTo] = useState<string>('');

  const [selectedCardIndex, setSelectedCardIndex] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);

  async function loadReports() {
    if (!user?.uid) return;

    try {
      setLoading(true);
      const reportsData = await getMarketerReports(user.uid);

setReports(reportsData);
setFilteredReports(reportsData);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load reports';
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user?.uid) {
      loadReports();
    }
  }, [user]);

  useEffect(() => {
    if (selectedCardIndex >= filteredReports.length) {
      setSelectedCardIndex(0);
    }
  }, [filteredReports, selectedCardIndex]);

  useEffect(() => {
    if (filteredReports.length && cardRefs.current[selectedCardIndex]) {
      cardRefs.current[selectedCardIndex]?.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [filteredReports, selectedCardIndex]);

  const uniqueActivityTypes = useMemo(() => {
    return [...new Set(
      reports
        .map((r) => r.activity)
        .filter((a): a is string => Boolean(a))
    )].sort();
  }, [reports]);

  const resetFilters = () => {
    setDraftActivityType('');
    setDraftDateFrom('');
    setDraftDateTo('');
    setKeyword('');
    setAppliedActivityType('');
    setAppliedDateFrom('');
    setAppliedDateTo('');
  };

  const handleApplyFilter = () => {
    setAppliedActivityType(draftActivityType);
    setAppliedDateFrom(draftDateFrom);
    setAppliedDateTo(draftDateTo);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      const lowerKeyword = keyword.trim().toLowerCase();
      const start = appliedDateFrom ? new Date(appliedDateFrom) : null;
      const end = appliedDateTo ? new Date(appliedDateTo) : null;
      if (end) end.setHours(23, 59, 59, 999);

      const filtered = reports.filter((report) => {
        if (appliedActivityType && report.activity !== appliedActivityType) return false;
        if (start && end) {
          const reportDate = new Date(report.reportDate);
          if (reportDate < start || reportDate > end) return false;
        }

        if (lowerKeyword) {
          const reportDate = new Date(report.reportDate);
          const searchable = [
            report.marketerName,
            report.activity,
            formatDate(reportDate),
            reportDate.toISOString().split('T')[0],
            JSON.stringify(report.activityData || {}),
          ]
            .join(' ')
            .toLowerCase();

          if (!searchable.includes(lowerKeyword)) return false;
        }

        return true;
      });

      setFilteredReports(filtered);
      setSelectedCardIndex(0);
    }, 300);

    return () => clearTimeout(timer);
  }, [keyword, appliedActivityType, appliedDateFrom, appliedDateTo, reports]);



  /**
   * Returns the first non-empty value for the given keys in activityData,
   * or null if none exist. Never returns 'N/A'.
   */
  const getField = (report: Report, keys: string[]): string | null => {
    for (const key of keys) {
      const val = report.activityData?.[key] || report.activityData?.[key.toLowerCase()];
      if (val && val.trim()) return val.trim();
    }
    return null;
  };

  /**
   * Determine which contextual field to show based on activityType.
   * Only one of institution / conference / hospital is shown per card.
   */
  const getContextualField = (report: Report): { label: string; value: string } | null => {
    const activity = report.activity || '';

    if (activity.includes('Conference') || activity.includes('conferences')) {
      const val = getField(report, ['conferenceName', 'conference']);
      return val ? { label: 'Conference', value: val } : null;
    }

    if (activity.includes('Hospital') || activity.includes('Hospitals')) {
      const val = getField(report, ['hospitalName']);
      return val ? { label: 'Hospital', value: val } : null;
    }

    if (activity.includes('Campaign') || activity === 'Campaigns conducted') {
      const val = getField(report, ['campaignName']);
      return val ? { label: 'Campaign', value: val } : null;
    }

    if (
      activity.includes('Institute') ||
      activity.includes('Institutes') ||
      activity.includes('Follow up')
    ) {
      const val = getField(report, ['institution', 'institutionName']);
      return val ? { label: 'Institution', value: val } : null;
    }

    return null;
  };

  const handlePrevious = () => {
    setSelectedCardIndex((prev) => Math.max(prev - 1, 0));
  };

  const handleNext = () => {
    setSelectedCardIndex((prev) => Math.min(prev + 1, filteredReports.length - 1));
  };

  const openReport = (reportId: string) => {
    router.push(`/reports/${reportId}`);
  };

  return (
    <div className="p-8 bg-[#f5f0e6] min-h-screen">
      {/* Page Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[#3f2d1f]">My Reports</h1>
          <p className="text-[#5f4a3b] mt-2">Browse your submitted reports.</p>
        </div>
        <Link
          href="/reports/create"
          className="px-5 py-3 bg-amber-700 text-white rounded-lg font-semibold hover:bg-amber-800 transition self-start lg:self-auto"
        >
          Create New Report
        </Link>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Filter Bar */}
<div className="space-y-4 mb-6">

  {/* Row 1 */}
  <div className="grid gap-4 md:grid-cols-3">

    {/* Activity Type */}
    <div>
      <label className="block text-sm font-medium text-slate-800 mb-2">
        Activity Type
      </label>
      <select
        value={draftActivityType}
        onChange={(e) => setDraftActivityType(e.target.value)}
        className="w-full px-4 py-3 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-200"
      >
        <option value="">All Activities</option>
        {uniqueActivityTypes.map((activity, index) => (
          <option key={`${activity}-${index}`} value={activity}>
            {activity}
          </option>
        ))}
      </select>
    </div>

    {/* Date From */}
    <div>
      <label className="block text-sm font-medium text-slate-800 mb-2">
        Date From
      </label>
      <input
        type="date"
        value={draftDateFrom}
        onChange={(e) => setDraftDateFrom(e.target.value)}
        className="w-full px-4 py-3 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-200"
      />
    </div>

    {/* Date To */}
    <div>
      <label className="block text-sm font-medium text-slate-800 mb-2">
        Date To
      </label>
      <input
        type="date"
        value={draftDateTo}
        onChange={(e) => setDraftDateTo(e.target.value)}
        className="w-full px-4 py-3 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-200"
      />
    </div>

  </div>

  {/* Row 2 */}
  <div className="flex flex-col md:flex-row gap-4 items-end">

    {/* Search */}
    <div className="flex-1">
      <label className="block text-sm font-medium text-slate-800 mb-2">
        Search
      </label>

      <div className="relative">
        <span className="absolute inset-y-0 left-4 flex items-center text-slate-400">
          <Search className="w-4 h-4" />
        </span>

        <input
          type="text"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Search Reports..."
          className="w-full pl-11 pr-4 py-3 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-200"
        />
      </div>
    </div>

    <button
      type="button"
      onClick={handleApplyFilter}
      className="px-5 py-3 bg-amber-700 text-white rounded-lg font-semibold hover:bg-amber-800 transition"
    >
      Apply Filters
    </button>

    <button
      type="button"
      onClick={resetFilters}
      className="px-5 py-3 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition bg-white"
    >
      Reset
    </button>

  </div>

</div>

      {/* Count + Navigation */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Showing {filteredReports.length} of {reports.length} reports
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handlePrevious}
            disabled={selectedCardIndex <= 0}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed bg-white"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={selectedCardIndex >= filteredReports.length - 1}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed bg-white"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Cards or Loading/Empty States */}
      {loading ? (
        <div className="flex justify-center py-24">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-amber-700"></div>
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-slate-600">
          <FileText className="mx-auto mb-4 h-12 w-12 text-slate-400" />
          <p className="text-lg font-semibold">
            {reports.length === 0 ? 'No reports yet' : 'No reports found'}
          </p>
          <p className="mt-2 text-sm text-slate-500">
            {reports.length === 0
              ? "You haven't submitted any reports yet."
              : 'Try a different filter or reset the search.'}
          </p>
          {reports.length === 0 && (
            <Link
              href="/reports/create"
              className="mt-4 inline-block text-[#6f4e37] hover:text-[#3f2d1f] font-medium"
            >
              Create your first report →
            </Link>
          )}
        </div>
      ) : (
        <div className="relative">
          <div
            ref={scrollContainerRef}
            className="flex snap-x snap-mandatory overflow-x-auto pb-6 no-scrollbar gap-4"
          >
            {filteredReports.map((report, index) => {
              const isActive = index === selectedCardIndex;
              const locationVal = getField(report, ['location']);
              const contextualField = getContextualField(report);

              return (
                <div
                  key={report.id}
                  ref={(el) => { cardRefs.current[index] = el; }}
                  onClick={() => setSelectedCardIndex(index)}
                  onDoubleClick={() => openReport(report.id)}
                  className={`min-w-[280px] sm:min-w-[320px] shrink-0 snap-center rounded-3xl border p-6 shadow-sm transition duration-300 cursor-pointer ${isActive
                    ? 'scale-105 border-amber-300 bg-white shadow-xl'
                    : 'border-slate-200 bg-white hover:-translate-y-1 hover:shadow-lg'
                    }`}
                >
                  {/* Card Header: Activity label */}
                  <div className="mb-6">
                    <p className="text-xs uppercase tracking-[0.3em] text-amber-700 font-semibold">Activity</p>
                    <p className="mt-2 text-lg font-semibold text-slate-900">{report.activity}</p>
                  </div>

                  {/* Card Fields — strictly conditional, no N/A */}
                  <div className="space-y-4 text-sm text-slate-700">
                    {locationVal && (
                      <div>
                        <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Location</p>
                        <p className="mt-1">{locationVal}</p>
                      </div>
                    )}

                    {contextualField && (
                      <div>
                        <p className="text-xs uppercase tracking-[0.3em] text-slate-500">
                          {contextualField.label}
                        </p>
                        <p className="mt-1">{contextualField.value}</p>
                      </div>
                    )}

                    <div>
                      <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Submission Date</p>
                      <p className="mt-1">{formatDate(report.reportDate)}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 text-sm text-slate-500">
            Double-click a card to open full report details.
          </div>
        </div>
      )}
    </div>
  );
}
