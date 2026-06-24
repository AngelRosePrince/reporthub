/**
 * Create Report Page
 * Form page to submit a new report.
 * Supports ?profileId=...&profileType=... query params for pre-filling from profile cards.
 */

'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { ReportForm } from '@/components';
import { createReport } from '@/lib/firestore';
import { useAuth } from '@/hooks/useAuth';
import { useRouter, useSearchParams } from 'next/navigation';
import { Report } from '@/types';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

function CreateReportContent() {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Read optional profile context from query params
  const profileId = searchParams.get('profileId');
  const profileType = searchParams.get('profileType') as 'hospital' | 'institution' | null;
  const profileName = searchParams.get('profileName');

  const handleSubmit = async (reportData: {
    activity: string;
    dynamicFields: Record<string, string>;
    reportDate: string;
  }) => {
    if (!user) {
      setError('User not authenticated');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const report: Report = {
        id: '',
        marketerId: user.uid,
        marketerName: user.name,
        activity: reportData.activity,
        activityData: reportData.dynamicFields,
        reportDate: new Date(reportData.reportDate),
        status: 'submitted',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await createReport(report);
      router.push('/marketer/reports');
    } catch (err: any) {
      setError(err.message || 'Failed to create report');
      console.error('Error creating report:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-8 bg-[#f5f0e6] min-h-screen">
      {/* Page Header */}
      <div className="mb-8 flex items-center gap-4">
        <Link
          href={profileId ? '/marketer/profiles' : '/marketer/reports'}
          className="p-2 hover:bg-amber-100 rounded-lg transition text-[#6f4e37]"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-[#3f2d1f]">
            {profileName ? `Create Report — ${profileName}` : 'Create New Report'}
          </h1>
          <p className="text-[#5f4a3b] mt-1">
            {profileName
              ? `Profile data has been pre-filled. Select an activity to continue.`
              : 'Submit your daily work report'}
          </p>
        </div>
      </div>

      {/* Form Container */}
      <div className="max-w-4xl bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
        <ReportForm
          onSubmit={handleSubmit}
          isLoading={isLoading}
          error={error}
          initialProfileType={profileType}
          initialProfileId={profileId}
        />
      </div>
    </div>
  );
}

export default function CreateReportPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center items-center h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-700" />
        </div>
      }
    >
      <CreateReportContent />
    </Suspense>
  );
}
