import { useState, useCallback } from 'react';
import { useAuthStore } from '@/stores/authStore';
import type { CreditApplication, ApplicationStatus } from '@/types';

export function useApplication() {
  const token = useAuthStore(state => state.token);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createApplication = useCallback(async (
    data: {
      consumerId: string;
      productType: string;
      requestedAmount: number;
      purpose: string;
      term?: number;
    }
  ): Promise<CreditApplication> => {
    if (!token) throw new Error('Not authenticated');
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/applications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token.accessToken}`,
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error('Failed to create application');
      }

      const application = await response.json();
      return application;
    } catch (err: any) {
      setError(err.message || 'Failed to create application');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [token]);

  const getApplication = useCallback(async (
    applicationId: string
  ) => {
    if (!token) throw new Error('Not authenticated');
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/applications/${applicationId}`, {
        headers: {
          'Authorization': `Bearer ${token.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch application');
      }

      const data = await response.json();
      return data;
    } catch (err: any) {
      setError(err.message || 'Failed to fetch application');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [token]);

  const submitApplication = useCallback(async (
    applicationId: string
  ) => {
    if (!token) throw new Error('Not authenticated');
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/applications/${applicationId}/submit`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to submit application');
      }

      const result = await response.json();
      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to submit application');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [token]);

  const approveApplication = useCallback(async (
    applicationId: string,
    data: {
      approvedAmount: number;
      interestRate: number;
      term: number;
      conditions?: string[];
    }
  ) => {
    if (!token) throw new Error('Not authenticated');
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/applications/${applicationId}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token.accessToken}`,
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error('Failed to approve application');
      }

      const application = await response.json();
      return application;
    } catch (err: any) {
      setError(err.message || 'Failed to approve application');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [token]);

  const declineApplication = useCallback(async (
    applicationId: string,
    reason: string
  ) => {
    if (!token) throw new Error('Not authenticated');
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/applications/${applicationId}/decline`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token.accessToken}`,
        },
        body: JSON.stringify({ reason }),
      });

      if (!response.ok) {
        throw new Error('Failed to decline application');
      }

      const application = await response.json();
      return application;
    } catch (err: any) {
      setError(err.message || 'Failed to decline application');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [token]);

  return {
    createApplication,
    getApplication,
    submitApplication,
    approveApplication,
    declineApplication,
    loading,
    error,
  };
}