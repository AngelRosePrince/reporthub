/**
 * Sidebar Component
 * Navigation sidebar for dashboards
 */

'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  Users,
  FileText,
  Settings,
  ChevronRight,
  DollarSign,
  Building,
  HeartPulse,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: number;
}

export const Sidebar: React.FC = () => {
  const pathname = usePathname();
  const { user } = useAuth();

  const adminNavItems: NavItem[] = [
    {
      label: 'Dashboard',
      href: '/admin',
      icon: <BarChart3 className="w-5 h-5" />,
    },
    {
      label: 'Reports',
      href: '/admin/reports',
      icon: <FileText className="w-5 h-5" />,
    },
    {
      label: 'Budget Analysis',
      href: '/admin/budget-analysis',
      icon: <DollarSign className="w-5 h-5" />,
    },
    {
      label: 'Profiles',
      href: '/admin/profiles',
      icon: <Building className="w-5 h-5" />,
    },
    {
      label: 'Marketers',
      href: '/admin/marketers',
      icon: <Users className="w-5 h-5" />,
    },
  ];

  const marketerNavItems: NavItem[] = [
    {
      label: 'Dashboard',
      href: '/marketer',
      icon: <BarChart3 className="w-5 h-5" />,
    },
    {
      label: 'My Reports',
      href: '/marketer/reports',
      icon: <FileText className="w-5 h-5" />,
    },
    {
      label: 'Profiles',
      href: '/marketer/profiles',
      icon: <Building className="w-5 h-5" />,
    },
  ];

  const navItems =
    user?.role === 'admin' ? adminNavItems : marketerNavItems;

  const isActive = (href: string) => {
    // Dashboard should only be active on exact dashboard route
    if (href === '/admin') {
      return pathname === '/admin';
    }

    if (href === '/marketer') {
      return pathname === '/marketer';
    }

    // Other menu items can match nested routes
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="w-72 bg-amber-50 border-r border-amber-200 sticky top-0 h-screen flex flex-col">
      {/* Navigation Items */}
      <nav className="flex-1 px-5 py-6 space-y-2">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center justify-between px-4 py-3 rounded-3xl transition ${
              isActive(item.href)
                ? 'bg-amber-100 text-amber-950 font-semibold shadow-sm'
                : 'text-slate-700 hover:bg-amber-100 hover:text-amber-950'
            }`}
          >
            <div className="flex items-center gap-3">
              {item.icon}
              <span>{item.label}</span>
            </div>

            <div className="flex items-center gap-2">
              {item.badge && (
                <span className="bg-red-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
                  {item.badge}
                </span>
              )}

              {isActive(item.href) && (
                <ChevronRight className="w-5 h-5" />
              )}
            </div>
          </Link>
        ))}
      </nav>

      {/* Settings */}
      <div className="px-4 py-6 border-t border-gray-200">
        <button className="w-full flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition">
          <Settings className="w-5 h-5" />
          <span>Settings</span>
        </button>
      </div>
    </div>
  );
};