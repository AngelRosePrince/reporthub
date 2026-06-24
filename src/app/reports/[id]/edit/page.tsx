/**
 * Edit Report Page
 * Edit an existing report (for marketer owners only)
 */

'use client';

import React, { useState, useEffect } from 'react';
import { ReportForm } from '@/components';
import { getReportById, updateReport } from '@/lib/firestore';
import { useAuth } from '@/hooks/useAuth';
import { useParams, useRouter } from 'next/navigation';
import { Report } from '@/types';
import Link from 'next/link';
import { ArrowLeft, AlertCircle } from 'lucide-react';

export default function EditReportPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const reportId = params.id as string;

  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadReport = async () => {
      try {
        setLoading(true);
        const data = await getReportById(reportId);
        if (data) {
          // Check if user is the owner or admin
          if (user?.uid === data.marketerId || user?.role === 'admin') {
            setReport(data);
          } else {
            setError('You do not have permission to edit this report');
          }
        } else {
          setError('Report not found');
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (reportId && user) {
      loadReport();
    }
  }, [reportId, user]);

  const handleSubmit = async (reportData: {
    activity: string;
    dynamicFields: Record<string, string>;
    reportDate: string;
  }) => {
    try {
      setIsSubmitting(true);
      setError(null);

      const updates: Partial<Report> = {
        activity: reportData.activity,
        activityData: reportData.dynamicFields,
        reportDate: new Date(reportData.reportDate),
        updatedAt: new Date(),
      };

      await updateReport(reportId, updates);
      router.push(`/marketer/reports`);
    } catch (err: any) {
      setError(err.message || 'Failed to update report');
      console.error('Error updating report:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#6f4e37]"></div>
        </div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="p-8">
        <Link
          href="/marketer/reports"
          className="flex items-center gap-2 text-[#6f4e37] hover:text-[#3f2d1f] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Reports
        </Link>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-red-700 font-medium">Error</p>
            <p className="text-red-600 text-sm">{error || 'Report not found'}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Page Header */}
      <div className="mb-8 flex items-center gap-4">
        <Link
          href="/marketer/reports"
          className="p-2 hover:bg-gray-200 rounded-lg transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Edit Report</h1>
          <p className="text-gray-600 mt-2">Update your report details</p>
        </div>
      </div>

      {/* Form Container */}
      <div className="max-w-4xl bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <ReportForm
          onSubmit={handleSubmit}
          initialData={report}
          isLoading={isSubmitting}
          error={error}
        />
      </div>
    </div>
  );
}
