import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ConsumerClient } from '../ConsumerClient';
import type { Consumer, ConsumerSearchRequest, PaginatedResponse } from '@/types';

// Mock fetch globally
global.fetch = vi.fn();

describe('ConsumerClient', () => {
  let client: ConsumerClient;
  const mockToken = 'mock-jwt-token';
  const baseUrl = 'http://localhost:3003';

  const mockConsumer: Consumer = {
    id: 'consumer-123',
    firstName: 'John',
    lastName: 'Doe',
    middleName: 'Michael',
    dateOfBirth: new Date('1980-01-01'),
    ssn: 'XXX-XX-1234',
    email: 'john.doe@email.com',
    phone: '+1234567890',
    address: {
      street1: '123 Main St',
      street2: 'Apt 4B',
      city: 'Springfield',
      state: 'IL',
      zipCode: '62701',
      country: 'USA',
    },
    employmentStatus: 'EMPLOYED',
    annualIncome: 75000,
    createdAt: new Date('2023-01-01'),
    updatedAt: new Date('2024-01-15'),
  };

  beforeEach(() => {
    client = new ConsumerClient(baseUrl);
    vi.clearAllMocks();
  });

  describe('getConsumer', () => {
    it('should fetch consumer by ID', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockConsumer,
      });

      const result = await client.getConsumer(mockToken, mockConsumer.id);

      expect(result).toEqual(mockConsumer);
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/consumers/${mockConsumer.id}`,
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
          }),
        })
      );
    });

    it('should handle consumer not found', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({ error: 'Consumer not found' }),
      });

      await expect(client.getConsumer(mockToken, 'invalid-id')).rejects.toThrow('Consumer not found');
    });
  });

  describe('searchConsumers', () => {
    it('should search consumers by name [REQ-002]', async () => {
      const searchRequest: ConsumerSearchRequest = {
        name: 'John',
      };

      const mockResponse: PaginatedResponse<Consumer> = {
        data: [mockConsumer],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await client.searchConsumers(mockToken, searchRequest);

      expect(result).toEqual(mockResponse);
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/consumers/search`,
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify({ ...searchRequest, page: 1, limit: 10 }),
        })
      );
    });

    it('should support partial name search [REQ-002]', async () => {
      const searchRequest: ConsumerSearchRequest = {
        name: 'Jo', // Partial search
      };

      const mockResponse: PaginatedResponse<Consumer> = {
        data: [
          mockConsumer,
          {
            ...mockConsumer,
            id: 'consumer-456',
            firstName: 'Joseph',
            lastName: 'Smith',
            email: 'joseph.smith@email.com',
          },
        ],
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await client.searchConsumers(mockToken, searchRequest);

      expect(result.data).toHaveLength(2);
      expect(result.data.every(c => c.firstName.toLowerCase().startsWith('jo'))).toBe(true);
    });

    it('should search by email', async () => {
      const searchRequest: ConsumerSearchRequest = {
        email: 'john.doe@email.com',
      };

      const mockResponse: PaginatedResponse<Consumer> = {
        data: [mockConsumer],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await client.searchConsumers(mockToken, searchRequest);

      expect(result.data[0].email).toBe(searchRequest.email);
    });

    it('should search by phone number', async () => {
      const searchRequest: ConsumerSearchRequest = {
        phone: '+1234567890',
      };

      const mockResponse: PaginatedResponse<Consumer> = {
        data: [mockConsumer],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await client.searchConsumers(mockToken, searchRequest);

      expect(result.data[0].phone).toBe(searchRequest.phone);
    });
  });

  describe('createConsumer', () => {
    it('should create a new consumer', async () => {
      const newConsumer: Partial<Consumer> = {
        firstName: 'Jane',
        lastName: 'Smith',
        dateOfBirth: new Date('1985-05-15'),
        ssn: '123-45-6789',
        email: 'jane.smith@email.com',
        phone: '+1987654321',
        address: {
          street1: '456 Oak Ave',
          city: 'Chicago',
          state: 'IL',
          zipCode: '60601',
          country: 'USA',
        },
        employmentStatus: 'EMPLOYED',
        annualIncome: 85000,
      };

      const mockCreatedConsumer: Consumer = {
        ...newConsumer as Consumer,
        id: 'consumer-new',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockCreatedConsumer,
      });

      const result = await client.createConsumer(mockToken, newConsumer);

      expect(result).toMatchObject(newConsumer);
      expect(result.id).toBeDefined();
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/consumers`,
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify(newConsumer),
        })
      );
    });
  });

  describe('updateConsumer', () => {
    it('should update consumer information', async () => {
      const consumerId = 'consumer-123';
      const updates: Partial<Consumer> = {
        email: 'newemail@email.com',
        phone: '+1999888777',
        annualIncome: 90000,
      };

      const mockUpdatedConsumer: Consumer = {
        ...mockConsumer,
        ...updates,
        updatedAt: new Date(),
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockUpdatedConsumer,
      });

      const result = await client.updateConsumer(mockToken, consumerId, updates);

      expect(result.email).toBe(updates.email);
      expect(result.phone).toBe(updates.phone);
      expect(result.annualIncome).toBe(updates.annualIncome);
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/consumers/${consumerId}`,
        expect.objectContaining({
          method: 'PATCH',
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify(updates),
        })
      );
    });
  });

  describe('verifyConsumerIdentity', () => {
    it('should verify consumer identity with SSN and DOB', async () => {
      const consumerId = 'consumer-123';
      const verificationData = {
        ssn: '123-45-6789',
        dateOfBirth: '1980-01-01',
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ verified: true }),
      });

      const result = await client.verifyConsumerIdentity(mockToken, consumerId, verificationData);

      expect(result).toBe(true);
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/consumers/${consumerId}/verify`,
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify(verificationData),
        })
      );
    });

    it('should return false for failed verification', async () => {
      const consumerId = 'consumer-123';
      const verificationData = {
        ssn: 'wrong-ssn',
        dateOfBirth: '1990-01-01',
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ verified: false }),
      });

      const result = await client.verifyConsumerIdentity(mockToken, consumerId, verificationData);

      expect(result).toBe(false);
    });
  });

  describe('getConsumerStats', () => {
    it('should fetch consumer statistics', async () => {
      const mockStats = {
        totalConsumers: 15000,
        activeConsumers: 12500,
        newConsumersThisMonth: 250,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockStats,
      });

      const result = await client.getConsumerStats(mockToken);

      expect(result).toEqual(mockStats);
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/consumers/stats`,
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
          }),
        })
      );
    });
  });
});