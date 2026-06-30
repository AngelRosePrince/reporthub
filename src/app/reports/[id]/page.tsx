/**
 * Report Detail Page
 * View a specific report
 */

'use client';

import React, { useState, useEffect } from 'react';
import { getReportById } from '@/lib/firestore';
import { Report } from '@/types';
import { formatDate, formatDateTime, truncateText } from '@/utils/helpers';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Loader, Pencil } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';

export default function ReportDetailPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const reportId = params.id as string;
  const { user } = useAuth();

  // Determine where the user came from via ?from= query param or browser history
  const fromParam = searchParams.get('from');

  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadReport = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getReportById(reportId);
        if (data) {
          if (user && user.role !== 'admin' && user.uid !== data.marketerId) {
            setError('You do not have permission to view this report');
          } else {
            setReport(data);
          }
        } else {
          setError('Report not found');
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to load report';
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    if (reportId && user) {
      loadReport();
    }
  }, [reportId, user]);

  // Smart back navigation: use ?from= param, or router.back() for history-based nav
  const handleBack = () => {
    if (fromParam) {
      router.push(fromParam);
    } else {
      router.back();
    }
  };

  // Determine a fallback label based on fromParam
  const getBackLabel = () => {
    if (!fromParam) return 'Back';
    if (fromParam.includes('/profile')) return 'Back to Profile';
    if (fromParam.includes('/admin/reports')) return 'Back to Reports';
    if (fromParam.includes('/marketer/reports')) return 'Back to Reports';
    if (fromParam.includes('/admin')) return 'Back to Dashboard';
    if (fromParam.includes('/marketer')) return 'Back to Dashboard';
    return 'Back';
  };

  if (loading) {
    return (
      <div className="p-8">
        <div className="flex justify-center items-center h-64">
          <Loader className="w-8 h-8 animate-spin text-[#6f4e37]" />
        </div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="p-8">
        <button
          onClick={handleBack}
          className="flex items-center gap-2 text-[#6f4e37] hover:text-[#3f2d1f] mb-6 font-medium transition"
        >
          <ArrowLeft className="w-4 h-4" />
          {getBackLabel()}
        </button>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700">{error || 'Report not found'}</p>
        </div>
      </div>
    );
  }

  // Compute display ID: prefer serialId stored in report, fallback to truncated Firestore ID
  const displayId = (report as Report & { serialId?: string }).serialId || truncateText(report.id, 10);

  return (
    <div className="p-8">
      {/* Back Button */}
      <button
        onClick={handleBack}
        className="flex items-center gap-2 text-[#6f4e37] hover:text-[#3f2d1f] mb-6 font-medium transition"
      >
        <ArrowLeft className="w-4 h-4" />
        {getBackLabel()}
      </button>

      {/* Report Container */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#a67b5b] to-[#8b6244] text-white p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <h1 className="text-3xl font-bold mb-2">{report.activity}</h1>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4 text-[#f4e8db]">
                <div>
                  <p className="text-xs opacity-80">Submitted By</p>
                  <p className="font-semibold">{report.marketerName}</p>
                </div>
                <div>
                  <p className="text-xs opacity-80">Report Date</p>
                  <p className="font-semibold">
                    {formatDate(new Date(report.reportDate))}
                  </p>
                </div>
                <div>
                  <p className="text-xs opacity-80">Submitted At</p>
                  <p className="font-semibold">{formatDateTime(report.createdAt)}</p>
                </div>
              </div>
            </div>

            {/* Edit button — marketer only */}
            {user?.role === 'marketer' && user.uid === report.marketerId && (
              <Link
                href={`/reports/${report.id}/edit`}
                title="Edit report"
                className="flex-shrink-0 flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg transition font-medium text-sm backdrop-blur-sm border border-white/30"
              >
                <Pencil className="w-4 h-4" />
                Edit
              </Link>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-8 space-y-6">
          {/* Activity Details */}
          <div>
            <h3 className="text-sm font-semibold text-gray-600 mb-3 uppercase">
              Activity Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(report.activityData || {}).map(([key, value]) =>
                value && value.trim() ? (
                  <div
                    key={key}
                    className="bg-gray-50 rounded-lg border border-gray-200 p-4"
                  >
                    <p className="text-xs text-gray-600 mb-1 uppercase">
                      {key
                        .replace(/([A-Z])/g, ' $1')
                        .replace(/^./, (char) => char.toUpperCase())}
                    </p>
                    <p className="text-gray-700">{value}</p>
                  </div>
                ) : null
              )}
            </div>
          </div>

          <hr className="border-gray-200" />

          {/* Work Description */}
          {report.workDescription && (
            <div>
              <h3 className="text-sm font-semibold text-gray-600 mb-3 uppercase">
                Work Description
              </h3>
              <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                {report.workDescription}
              </p>
            </div>
          )}

          {/* Tasks Completed */}
          {report.tasksCompleted && (
            <div>
              <h3 className="text-sm font-semibold text-gray-600 mb-3 uppercase">
                Tasks Completed
              </h3>
              <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                {report.tasksCompleted}
              </p>
            </div>
          )}

          {/* Issues and Challenges */}
          {report.issues && (
            <div>
              <h3 className="text-sm font-semibold text-gray-600 mb-3 uppercase">
                Issues/Challenges
              </h3>
              <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                {report.issues}
              </p>
            </div>
          )}

          {/* Next Action Plan */}
          {report.nextPlan && (
            <div>
              <h3 className="text-sm font-semibold text-gray-600 mb-3 uppercase">
                Next Action Plan
              </h3>
              <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                {report.nextPlan}
              </p>
            </div>
          )}

          {/* Meta footer */}
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-gray-600">Created At</p>
              <p className="text-sm font-medium text-gray-900">
                {formatDateTime(report.createdAt)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-600">Last Updated</p>
              <p className="text-sm font-medium text-gray-900">
                {formatDateTime(report.updatedAt)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-600">Report ID</p>
              <p className="text-sm font-medium text-gray-900 font-mono">
                {displayId}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
