import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CreditRatingClient } from '../CreditRatingClient';
import type { CreditRating, CreditHistory } from '@/types';

// Mock fetch globally
global.fetch = vi.fn();

describe('CreditRatingClient', () => {
  let client: CreditRatingClient;
  const mockToken = 'mock-jwt-token';
  const baseUrl = 'http://localhost:3004';

  const mockCreditRating: CreditRating = {
    id: 'rating-123',
    consumerId: 'consumer-123',
    score: 750,
    rating: 'GOOD',
    reportDate: new Date('2024-01-15'),
    bureau: 'EQUIFAX',
    factors: [
      {
        code: 'PAY_HISTORY',
        description: 'Excellent payment history',
        impact: 'POSITIVE',
        weight: 0.35,
      },
      {
        code: 'CREDIT_UTIL',
        description: 'Low credit utilization',
        impact: 'POSITIVE',
        weight: 0.30,
      },
    ],
  };

  beforeEach(() => {
    client = new CreditRatingClient(baseUrl);
    vi.clearAllMocks();
  });

  describe('getCurrentRating', () => {
    it('should fetch current credit rating for consumer [REQ-003]', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockCreditRating,
      });

      const result = await client.getCurrentRating(mockToken, 'consumer-123');

      expect(result).toEqual(mockCreditRating);
      expect(result.score).toBe(750);
      expect(result.rating).toBe('GOOD');
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/consumers/consumer-123/credit-rating`,
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
          }),
        })
      );
    });
  });

  describe('getCreditHistory', () => {
    it('should fetch credit history with multiple ratings', async () => {
      const mockHistory: CreditHistory = {
        consumerId: 'consumer-123',
        ratings: [
          mockCreditRating,
          {
            ...mockCreditRating,
            id: 'rating-122',
            score: 720,
            reportDate: new Date('2023-12-15'),
          },
          {
            ...mockCreditRating,
            id: 'rating-121',
            score: 690,
            rating: 'FAIR',
            reportDate: new Date('2023-11-15'),
          },
        ],
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockHistory,
      });

      const result = await client.getCreditHistory(mockToken, 'consumer-123');

      expect(result.ratings).toHaveLength(3);
      expect(result.ratings[0].score).toBeGreaterThan(result.ratings[2].score);
    });
  });

  describe('getAggregatedScore', () => {
    it('should calculate aggregated score from all bureaus [REQ-004]', async () => {
      const mockAggregated = {
        score: 745,
        rating: 'GOOD' as const,
        lastUpdated: new Date('2024-01-15'),
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockAggregated,
      });

      const result = await client.getAggregatedScore(mockToken, 'consumer-123');

      expect(result.score).toBe(745);
      expect(result.rating).toBe('GOOD');
    });
  });

  describe('getCreditFactors', () => {
    it('should analyze credit factors with suggestions', async () => {
      const mockFactors = {
        positiveFactors: [
          {
            code: 'PAY_HISTORY',
            description: 'Excellent payment history',
            impact: 'POSITIVE' as const,
            weight: 0.35,
          },
        ],
        negativeFactors: [
          {
            code: 'HIGH_BALANCE',
            description: 'High credit card balances',
            impact: 'NEGATIVE' as const,
            weight: 0.20,
          },
        ],
        suggestions: [
          'Pay down credit card balances below 30% utilization',
          'Continue making on-time payments',
        ],
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockFactors,
      });

      const result = await client.getCreditFactors(mockToken, 'consumer-123');

      expect(result.positiveFactors).toHaveLength(1);
      expect(result.negativeFactors).toHaveLength(1);
      expect(result.suggestions).toHaveLength(2);
    });
  });

  describe('refreshCreditReport', () => {
    it('should request credit report refresh from all bureaus', async () => {
      const mockRefreshedRatings: CreditRating[] = [
        { ...mockCreditRating, bureau: 'EQUIFAX', score: 750 },
        { ...mockCreditRating, id: 'rating-124', bureau: 'EXPERIAN', score: 745 },
        { ...mockCreditRating, id: 'rating-125', bureau: 'TRANSUNION', score: 755 },
      ];

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockRefreshedRatings,
      });

      const result = await client.refreshCreditReport(mockToken, 'consumer-123');

      expect(result).toHaveLength(3);
      expect(result.map(r => r.bureau)).toEqual(['EQUIFAX', 'EXPERIAN', 'TRANSUNION']);
    });
  });

  describe('isCreditReportStale', () => {
    it('should check if credit report is outdated', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ isStale: true }),
      });

      const result = await client.isCreditReportStale(mockToken, 'consumer-123', 30);

      expect(result).toBe(true);
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/consumers/consumer-123/credit-rating/stale?thresholdDays=30`,
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
          }),
        })
      );
    });
  });
});