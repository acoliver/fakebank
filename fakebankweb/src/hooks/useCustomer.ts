import { useState, useCallback } from 'react';
import { useAuthStore } from '@/stores/authStore';
import type { Consumer, CustomerProfile, ConsumerSearchRequest } from '@/types';

export function useCustomer() {
  const token = useAuthStore(state => state.token);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const searchCustomers = useCallback(async (
    request: ConsumerSearchRequest
  ) => {
    if (!token) throw new Error('Not authenticated');
    
    setLoading(true);
    setError(null);
    
    try {
      const params = new URLSearchParams();
      if (request.name) params.append('query', request.name);
      if (request.email) params.append('query', request.email);
      if (request.phone) params.append('query', request.phone);
      if (request.id) params.append('query', request.id);
      
      const response = await fetch(`/api/customers/search?${params}`, {
        headers: {
          'Authorization': `Bearer ${token.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Search failed');
      }

      const data = await response.json();
      return data;
    } catch (err: any) {
      setError(err.message || 'Search failed');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [token]);

  const getCustomerProfile = useCallback(async (
    customerId: string
  ): Promise<CustomerProfile> => {
    if (!token) throw new Error('Not authenticated');
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/customers/${customerId}`, {
        headers: {
          'Authorization': `Bearer ${token.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch customer profile');
      }

      const data = await response.json();
      return data;
    } catch (err: any) {
      setError(err.message || 'Failed to fetch customer');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [token]);

  return {
    searchCustomers,
    getCustomerProfile,
    loading,
    error,
  };
}