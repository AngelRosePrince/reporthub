'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await logout();
      router.push('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  // Generate initials from user name
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="w-full px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">

          {/* LEFT SIDE */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#a67b5b] to-[#8b6244] flex items-center justify-center shadow-md">
              <span className="text-white font-bold text-sm">RH</span>
            </div>

            <h1 className="text-2xl font-bold text-slate-900">
              ReportHub
            </h1>
          </div>

          {/* RIGHT SIDE */}
          {user ? (
            <div className="flex items-center gap-3 ml-auto">

              {/* PROFILE AVATAR + USER INFO */}
              <Link
                href="/profile"
                className="flex items-center gap-3 px-3 py-1.5 rounded-xl hover:bg-amber-50 transition group"
                title="Go to Profile"
              >
                {/* Avatar Circle */}
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-white text-sm font-bold shadow-sm flex-shrink-0 group-hover:shadow-md transition-shadow">
                  {getInitials(user.name)}
                </div>

                {/* Name + Email */}
                <div className="flex flex-col items-start leading-tight">
                  <span className="text-sm font-semibold text-slate-900 group-hover:text-amber-800 transition">
                    {user.name}
                  </span>
                  <span className="text-xs text-slate-500">
                    {user.email}
                  </span>
                </div>
              </Link>

              {/* LOGOUT BUTTON */}
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-amber-50 hover:text-amber-900 rounded-lg transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>

            </div>
          ) : (
            <span className="text-sm text-slate-500">
              Not logged in
            </span>
          )}

        </div>
      </div>
    </nav>
  );
};