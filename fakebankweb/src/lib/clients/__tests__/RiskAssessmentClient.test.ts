import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RiskAssessmentClient } from '../RiskAssessmentClient';
import type { RiskAssessment, CreditApplication, PaginatedResponse } from '@/types';

// Mock fetch globally
global.fetch = vi.fn();

describe('RiskAssessmentClient', () => {
  let client: RiskAssessmentClient;
  const mockToken = 'mock-jwt-token';
  const baseUrl = 'http://localhost:3005';

  const mockApplication: CreditApplication = {
    id: 'app-123',
    consumerId: 'consumer-123',
    productType: 'PERSONAL_LOAN',
    requestedAmount: 25000,
    purpose: 'Debt consolidation',
    term: 60,
    status: 'PENDING',
    submittedDate: new Date('2024-01-15'),
    metadata: {},
  };

  const mockAssessment: RiskAssessment = {
    id: 'assess-123',
    applicationId: 'app-123',
    consumerId: 'consumer-123',
    productType: 'PERSONAL_LOAN',
    requestedAmount: 25000,
    riskScore: 82,
    riskLevel: 'LOW',
    recommendation: 'APPROVE',
    factors: [
      {
        category: 'Credit History',
        description: 'Good credit score',
        score: 85,
        weight: 0.40,
      },
      {
        category: 'Income',
        description: 'Stable income above requirements',
        score: 90,
        weight: 0.30,
      },
    ],
    assessmentDate: new Date('2024-01-15'),
  };

  beforeEach(() => {
    client = new RiskAssessmentClient(baseUrl);
    vi.clearAllMocks();
  });

  describe('createApplication', () => {
    it('should create a new credit application [REQ-004]', async () => {
      const newApplication: Partial<CreditApplication> = {
        consumerId: 'consumer-123',
        productType: 'PERSONAL_LOAN',
        requestedAmount: 25000,
        purpose: 'Debt consolidation',
        term: 60,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockApplication,
      });

      const result = await client.createApplication(mockToken, newApplication);

      expect(result).toEqual(mockApplication);
      expect(result.status).toBe('PENDING');
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/applications`,
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify(newApplication),
        })
      );
    });

    it('should support all product types [REQ-004]', async () => {
      const productTypes = ['PERSONAL_LOAN', 'MORTGAGE', 'AUTO_LOAN', 'CREDIT_CARD'] as const;
      
      for (const productType of productTypes) {
        const application: Partial<CreditApplication> = {
          consumerId: 'consumer-123',
          productType,
          requestedAmount: 50000,
          purpose: 'Test',
          term: 60,
        };

        (global.fetch as any).mockResolvedValueOnce({
          ok: true,
          json: async () => ({ ...mockApplication, productType }),
        });

        const result = await client.createApplication(mockToken, application);
        expect(result.productType).toBe(productType);
      }
    });
  });

  describe('submitApplication', () => {
    it('should submit application for risk assessment', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockAssessment,
      });

      const result = await client.submitApplication(mockToken, 'app-123');

      expect(result).toEqual(mockAssessment);
      expect(result.recommendation).toBe('APPROVE');
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/applications/app-123/submit`,
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
          }),
        })
      );
    });
  });

  describe('calculatePreliminaryRisk', () => {
    it('should calculate preliminary risk without full assessment', async () => {
      const mockPreliminary = {
        preliminaryScore: 78,
        estimatedRiskLevel: 'MEDIUM' as const,
        requiredDocuments: [
          'Proof of income',
          'Bank statements (3 months)',
          'ID verification',
        ],
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockPreliminary,
      });

      const result = await client.calculatePreliminaryRisk(mockToken, {
        consumerId: 'consumer-123',
        productType: 'PERSONAL_LOAN',
        requestedAmount: 25000,
        term: 60,
      });

      expect(result.preliminaryScore).toBe(78);
      expect(result.estimatedRiskLevel).toBe('MEDIUM');
      expect(result.requiredDocuments).toHaveLength(3);
    });
  });

  describe('getApplicationsByStatus', () => {
    it('should fetch applications by status [REQ-004]', async () => {
      const mockResponse: PaginatedResponse<CreditApplication> = {
        data: [
          mockApplication,
          { ...mockApplication, id: 'app-124', status: 'PENDING' },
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

      const result = await client.getApplicationsByStatus(mockToken, 'PENDING');

      expect(result.data).toHaveLength(2);
      expect(result.data.every(app => app.status === 'PENDING')).toBe(true);
    });
  });

  describe('overrideAssessment', () => {
    it('should allow supervisor to override assessment [REQ-005]', async () => {
      const override = {
        recommendation: 'DECLINE' as const,
        reason: 'Additional risk factors identified during manual review',
        overriddenBy: 'supervisor-123',
      };

      const mockOverriddenAssessment: RiskAssessment = {
        ...mockAssessment,
        recommendation: 'DECLINE',
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockOverriddenAssessment,
      });

      const result = await client.overrideAssessment(mockToken, 'assess-123', override);

      expect(result.recommendation).toBe('DECLINE');
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/assessments/assess-123/override`,
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify(override),
        })
      );
    });
  });

  describe('getRiskStats', () => {
    it('should fetch risk assessment statistics [REQ-011]', async () => {
      const mockStats = {
        totalApplications: 1500,
        approvalRate: 0.72,
        averageRiskScore: 75.5,
        riskDistribution: {
          LOW: 450,
          MEDIUM: 600,
          HIGH: 350,
          VERY_HIGH: 100,
        },
        productTypeBreakdown: {
          PERSONAL_LOAN: 600,
          MORTGAGE: 400,
          AUTO_LOAN: 350,
          CREDIT_CARD: 150,
        },
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockStats,
      });

      const result = await client.getRiskStats(mockToken);

      expect(result.totalApplications).toBe(1500);
      expect(result.approvalRate).toBe(0.72);
      expect(Object.values(result.riskDistribution).reduce((a, b) => a + b, 0)).toBe(1500);
    });
  });

  describe('withdrawApplication', () => {
    it('should allow application withdrawal', async () => {
      const withdrawnApp: CreditApplication = {
        ...mockApplication,
        status: 'WITHDRAWN',
        decidedDate: new Date(),
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => withdrawnApp,
      });

      const result = await client.withdrawApplication(
        mockToken,
        'app-123',
        'Customer decided not to proceed'
      );

      expect(result.status).toBe('WITHDRAWN');
    });
  });
});