/**
 * Marketer Layout
 * Layout wrapper for marketer pages
 */

'use client';

import React from 'react';
import { Navbar, Sidebar } from '@/components';
import { useProtectedRoute } from '@/hooks/useProtectedRoute';

export default function MarketerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { loading } = useProtectedRoute({ requiredRole: 'marketer' });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#6f4e37]"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto bg-gray-100">{children}</main>
      </div>
    </div>
  );
}
