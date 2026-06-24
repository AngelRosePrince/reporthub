/**
 * useProtectedRoute Hook
 * Protects pages that require authentication
 */

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from './useAuth';

interface UseProtectedRouteOptions {
  requiredRole?: 'admin' | 'marketer';
}

export const useProtectedRoute = (options?: UseProtectedRouteOptions) => {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      // Redirect to login if no user
      if (!user) {
        router.push('/login');
        return;
      }

      // Redirect inactive users to login
      if (user.status === 'inactive') {
        router.push('/login');
        return;
      }

      // Check role if required
      if (options?.requiredRole && user.role !== options.requiredRole) {
        // Redirect to appropriate dashboard
        if (user.role === 'admin') {
          router.push('/admin');
        } else {
          router.push('/marketer');
        }
      }
    }
  }, [user, loading, router, options?.requiredRole]);

  return { user, loading };
};
