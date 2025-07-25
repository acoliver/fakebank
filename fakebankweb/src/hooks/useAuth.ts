import { useAuthStore } from '@/stores/authStore';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import type { UserRole } from '@/types';

export function useAuth(requiredRoles?: UserRole[]) {
  const router = useRouter();
  const { user, token, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }

    if (requiredRoles && requiredRoles.length > 0) {
      const userRole = user?.roles?.[0]?.name;
      if (!userRole || !requiredRoles.includes(userRole)) {
        router.push('/dashboard');
      }
    }
  }, [isAuthenticated, user, requiredRoles, router]);

  const hasRole = (role: UserRole): boolean => {
    return user?.roles?.some(r => r.name === role) ?? false;
  };

  const hasAnyRole = (roles: UserRole[]): boolean => {
    return roles.some(role => hasRole(role));
  };

  return {
    user,
    token,
    isAuthenticated,
    hasRole,
    hasAnyRole,
  };
}