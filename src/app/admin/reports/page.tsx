/**
 * Admin Reports Page
 * View and filter all submitted reports
 */

'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { getAllMarketers, getAllReports, deleteReport } from '@/lib/firestore';
import { Report, User } from '@/types';
import { formatDate, formatDateString } from '@/utils/helpers';
import { ArrowLeft, ArrowRight, FileText, Search, Trash2, AlertTriangle, Filter, RotateCcw } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function AdminReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [filteredReports, setFilteredReports] = useState<Report[]>([]);
  const [marketers, setMarketers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Live search keyword (immediate — no Apply needed)
  const [keyword, setKeyword] = useState<string>('');

  // Draft filters (UI state — not applied until Apply is clicked)
  const [draftMarketer, setDraftMarketer] = useState<string>('');
  const [draftActivityType, setDraftActivityType] = useState<string>('');
  const [draftDateFrom, setDraftDateFrom] = useState<string>('');
  const [draftDateTo, setDraftDateTo] = useState<string>('');

  // Applied filters (drive the actual filtering logic)
  const [appliedMarketer, setAppliedMarketer] = useState<string>('');
  const [appliedActivityType, setAppliedActivityType] = useState<string>('');
  const [appliedDateFrom, setAppliedDateFrom] = useState<string>('');
  const [appliedDateTo, setAppliedDateTo] = useState<string>('');

  const [selectedCardIndex, setSelectedCardIndex] = useState(0);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const router = useRouter();

  useEffect(() => {
    loadData();
  }, []);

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

  const loadData = async () => {
    try {
      setLoading(true);
      const [reportsData, marketersData] = await Promise.all([
        getAllReports(),
        getAllMarketers(),
      ]);
      setReports(reportsData);
      setFilteredReports(reportsData);
      setMarketers(marketersData);
      setError(null);
      setSelectedCardIndex(0);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load admin reports';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const resetFilters = () => {
    setDraftMarketer('');
    setDraftActivityType('');
    setDraftDateFrom('');
    setDraftDateTo('');
    setKeyword('');
    setAppliedMarketer('');
    setAppliedActivityType('');
    setAppliedDateFrom('');
    setAppliedDateTo('');
  };

  const handleApplyFilter = () => {
    setAppliedMarketer(draftMarketer);
    setAppliedActivityType(draftActivityType);
    setAppliedDateFrom(draftDateFrom);
    setAppliedDateTo(draftDateTo);
  };

  // ── Filtering effect ──────────────────────────────────────────────────────
  useEffect(() => {
    const timer = setTimeout(() => {
      const lowerKeyword = keyword.trim().toLowerCase();
      const start = appliedDateFrom ? new Date(appliedDateFrom) : null;
      const end = appliedDateTo ? new Date(appliedDateTo) : null;
      if (end) end.setHours(23, 59, 59, 999);

      const filtered = reports.filter((report) => {
        // Marketer filter (first — matches required layout order)
        if (appliedMarketer && report.marketerName !== appliedMarketer) return false;

        // Activity type filter
        if (appliedActivityType && report.activity !== appliedActivityType) return false;

        // Date range filter
        if (start || end) {
          const reportDate = new Date(report.reportDate);
          if (start && reportDate < start) return false;
          if (end && reportDate > end) return false;
        }

        // Keyword search (live)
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
  }, [keyword, appliedMarketer, appliedActivityType, appliedDateFrom, appliedDateTo, reports]);

  // ── Derived data ──────────────────────────────────────────────────────────
  const uniqueActivityTypes = useMemo(() => {
    return [...new Set(
      reports
        .map((report) => report.activity)
        .filter((activity): activity is string => Boolean(activity))
    )].sort();
  }, [reports]);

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
   * Returns an object with label + value, or null if nothing to show.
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

  const openReport = (reportId: string) => {
    router.push(`/reports/${reportId}`);
  };

  const handlePrevious = () => {
    setSelectedCardIndex((prev) => Math.max(prev - 1, 0));
  };

  const handleNext = () => {
    setSelectedCardIndex((prev) => Math.min(prev + 1, filteredReports.length - 1));
  };

  const handleDeleteClick = (e: React.MouseEvent, reportId: string) => {
    e.stopPropagation();
    setConfirmDeleteId(reportId);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteId) return;
    const idToDelete = confirmDeleteId;

    // Optimistic update — remove from UI immediately
    setReports((prev) => prev.filter((r) => r.id !== idToDelete));
    setFilteredReports((prev) => prev.filter((r) => r.id !== idToDelete));
    setConfirmDeleteId(null);
    setSelectedCardIndex(0);

    try {
      setDeletingId(idToDelete);
      await deleteReport(idToDelete);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete report';
      setError(message);
      // Re-load data to restore state if delete failed
      await loadData();
    } finally {
      setDeletingId(null);
    }
  };

  const handleCancelDelete = () => {
    setConfirmDeleteId(null);
  };

  // Check if any filter is active (for badge indicator)
  const hasActiveFilters = appliedMarketer || appliedActivityType || appliedDateFrom || appliedDateTo;

  return (
    <div className="p-8">
      {/* ── Delete Confirmation Modal ─────────────────────────────────────── */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 p-8 max-w-sm w-full mx-4 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-red-100">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Delete Report</h2>
            </div>
            <p className="text-slate-600 text-sm mb-6 leading-relaxed">
              Are you sure you want to delete this report? This action is permanent and cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={handleCancelDelete}
                className="px-5 py-2.5 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition font-medium text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-semibold text-sm flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Page Header ───────────────────────────────────────────────────── */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#3f2d1f]">All Reports</h1>
        <p className="text-[#5f4a3b] mt-2">Browse and filter all submitted reports.</p>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* ── Filter Bar ────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 mb-6">
        {/*
          ROW 1: Marketer | Activity Type | Date From | Date To
        */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          {/* Marketer Dropdown — first field as required */}
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-2">Marketer</label>
            <select
              value={draftMarketer}
              onChange={(e) => setDraftMarketer(e.target.value)}
              className="w-full h-11 px-4 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200 text-sm bg-white"
            >
              <option value="">All Marketers</option>
              {marketers.map((m) => (
                <option key={m.uid} value={m.name}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          {/* Activity Type */}
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-2">Activity Type</label>
            <select
              value={draftActivityType}
              onChange={(e) => setDraftActivityType(e.target.value)}
              className="w-full h-11 px-4 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200 text-sm bg-white"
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
            <label className="block text-sm font-medium text-slate-800 mb-2">Date From</label>
            <input
              type="date"
              value={draftDateFrom}
              onChange={(e) => setDraftDateFrom(e.target.value)}
              className="w-full h-11 px-4 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200 text-sm"
            />
          </div>

          {/* Date To */}
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-2">Date To</label>
            <input
              type="date"
              value={draftDateTo}
              onChange={(e) => setDraftDateTo(e.target.value)}
              className="w-full h-11 px-4 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200 text-sm"
            />
          </div>
        </div>

        {/*
          ROW 2: Search Bar (full width flex-grow) | Apply Filters | Reset
        */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          {/* Search Bar — takes remaining width */}
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-800 mb-2">Search</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-4 flex items-center text-slate-400">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Live search by marketer, activity, date…"
                className="w-full h-11 pl-11 pr-4 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200 text-sm"
              />
            </div>
          </div>

          {/* Apply Filters Button */}
          <button
            type="button"
            onClick={handleApplyFilter}
            className="h-11 px-6 bg-amber-700 text-white rounded-lg font-semibold hover:bg-amber-800 transition text-sm flex items-center gap-2 whitespace-nowrap"
          >
            <Filter className="w-4 h-4" />
            Apply Filters
          </button>

          {/* Reset Button */}
          <button
            type="button"
            onClick={resetFilters}
            className="h-11 px-5 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition text-sm flex items-center gap-2 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </div>

        {/* Active filter chips */}
        {hasActiveFilters && (
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-2 items-center">
            <span className="text-xs text-slate-500 font-medium">Applied filters:</span>
            {appliedMarketer && (
              <span className="px-2.5 py-1 bg-amber-100 text-amber-800 text-xs rounded-full font-medium">
                Marketer: {appliedMarketer}
              </span>
            )}
            {appliedActivityType && (
              <span className="px-2.5 py-1 bg-amber-100 text-amber-800 text-xs rounded-full font-medium">
                Activity: {appliedActivityType}
              </span>
            )}
            {appliedDateFrom && (
              <span className="px-2.5 py-1 bg-amber-100 text-amber-800 text-xs rounded-full font-medium">
                From: {formatDateString(appliedDateFrom)}
              </span>
            )}
            {appliedDateTo && (
              <span className="px-2.5 py-1 bg-amber-100 text-amber-800 text-xs rounded-full font-medium">
                To: {formatDateString(appliedDateTo)}
              </span>
            )}
          </div>
        )}
      </div>

      {/* ── Count + Navigation ────────────────────────────────────────────── */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Showing <span className="font-semibold text-slate-800">{filteredReports.length}</span> of{' '}
          <span className="font-semibold text-slate-800">{reports.length}</span> reports
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handlePrevious}
            disabled={selectedCardIndex <= 0}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={selectedCardIndex >= filteredReports.length - 1}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* ── Report Cards ──────────────────────────────────────────────────── */}
      {loading ? (
        <div className="flex justify-center py-24">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-amber-700" />
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-slate-600">
          <FileText className="mx-auto mb-4 h-12 w-12 text-slate-400" />
          <p className="text-lg font-semibold">No reports found</p>
          <p className="mt-2 text-sm text-slate-500">Try a different filter or reset the search.</p>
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
                  className={`min-w-[280px] sm:min-w-[320px] shrink-0 snap-center rounded-3xl border p-6 shadow-sm transition duration-300 cursor-pointer ${
                    isActive
                      ? 'scale-105 border-amber-300 bg-white shadow-xl'
                      : 'border-slate-200 bg-white hover:-translate-y-1 hover:shadow-lg'
                  }`}
                >
                  {/* Card Header: Marketer name + Delete button */}
                  <div className="mb-6 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.3em] text-amber-700 font-semibold">
                        Marketer
                      </p>
                      <p className="mt-2 text-lg font-semibold text-slate-900">{report.marketerName}</p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteClick(e, report.id)}
                      disabled={deletingId === report.id}
                      title="Delete report"
                      className="flex-shrink-0 flex items-center justify-center w-9 h-9 rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Card Fields — strictly conditional, no N/A */}
                  <div className="space-y-4 text-sm text-slate-700">
                    <div>
                      <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Activity</p>
                      <p className="mt-1 font-medium text-slate-900">{report.activity}</p>
                    </div>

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
                      <p className="text-xs uppercase tracking-[0.3em] text-slate-500">
                        Submission Date
                      </p>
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
