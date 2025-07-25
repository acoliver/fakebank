import { useAuthStore } from '@/stores/authStore';
import { useCallback } from 'react';

export function useAudit() {
  const token = useAuthStore(state => state.token);

  const logAction = useCallback(async (
    action: string,
    resource: string,
    resourceId?: string,
    details?: Record<string, unknown>
  ) => {
    if (!token) return;

    try {
      await fetch('/api/audit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token.accessToken}`,
        },
        body: JSON.stringify({
          action,
          resource,
          resourceId,
          details,
        }),
      });
    } catch (error) {
      console.error('Failed to log audit action:', error);
    }
  }, [token]);

  return { logAction };
}