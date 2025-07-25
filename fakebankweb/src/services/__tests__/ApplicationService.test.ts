import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ApplicationService, getApplicationService } from '../ApplicationService';
import { RiskAssessmentClient, CreditRatingClient, ConsumerClient } from '@lib/clients';

vi.mock('@lib/clients');

describe('ApplicationService', () => {
  let applicationService: ApplicationService;
  let mockRiskAssessmentClient: any;
  let mockCreditRatingClient: any;
  let mockConsumerClient: any;

  beforeEach(() => {
    vi.clearAllMocks();
    
    mockRiskAssessmentClient = {
      createApplication: vi.fn(),
      getApplication: vi.fn(),
      updateApplication: vi.fn(),
      submitApplication: vi.fn(),
      getAssessment: vi.fn(),
      getApplicationsByStatus: vi.fn(),
      calculatePreliminaryRisk: vi.fn(),
      getApplicationStats: vi.fn(),
    };
    
    mockCreditRatingClient = {
      getCurrentRating: vi.fn(),
    };
    
    mockConsumerClient = {
      getConsumer: vi.fn(),
    };

    (RiskAssessmentClient as any).mockImplementation(() => mockRiskAssessmentClient);
    (CreditRatingClient as any).mockImplementation(() => mockCreditRatingClient);
    (ConsumerClient as any).mockImplementation(() => mockConsumerClient);
    
    applicationService = new ApplicationService();
  });

  describe('createApplication', () => {
    it('should create all types of credit applications [REQ-004]', async () => {
      const applicationTypes = ['PERSONAL_LOAN', 'MORTGAGE', 'AUTO_LOAN', 'CREDIT_CARD'] as const;
      
      for (const productType of applicationTypes) {
        const mockApplication = {
          id: `app-${productType}`,
          consumerId: 'consumer-123',
          productType,
          requestedAmount: 25000,
          purpose: 'Test',
          term: 60,
          status: 'DRAFT',
        };

        mockRiskAssessmentClient.createApplication.mockResolvedValue(mockApplication);

        const result = await applicationService.createApplication('token', {
          consumerId: 'consumer-123',
          productType,
          requestedAmount: 25000,
          purpose: 'Test',
          term: 60,
        });

        expect(result.productType).toBe(productType);
        expect(result.status).toBe('DRAFT');
      }
    });
  });

  describe('submitApplication', () => {
    it('should submit draft application for assessment [REQ-004]', async () => {
      const mockAssessment = {
        id: 'assess-123',
        applicationId: 'app-123',
        riskScore: 82,
        riskLevel: 'LOW',
        recommendation: 'APPROVE',
      };

      mockRiskAssessmentClient.submitApplication.mockResolvedValue(mockAssessment);

      const result = await applicationService.submitApplication('token', 'app-123');

      expect(result.assessment.recommendation).toBe('APPROVE');
    });
  });

  describe('checkEligibility', () => {
    it('should check preliminary eligibility', async () => {
      const mockEligibility = {
        preliminaryScore: 75,
        estimatedRiskLevel: 'MEDIUM',
        requiredDocuments: ['Proof of income', 'Bank statements'],
      };

      mockRiskAssessmentClient.calculatePreliminaryRisk.mockResolvedValue(mockEligibility);

      const result = await applicationService.checkEligibility('token', {
        consumerId: 'consumer-123',
        productType: 'PERSONAL_LOAN',
        requestedAmount: 25000,
      });

      expect(result.eligible).toBeDefined();
      expect(result.requiredDocuments).toHaveLength(2);
    });
  });

  describe('approveApplication', () => {
    it('should allow supervisor to approve application [REQ-005]', async () => {
      const mockApprovedApp = {
        id: 'app-123',
        status: 'APPROVED',
        decidedDate: new Date(),
      };

      mockRiskAssessmentClient.updateApplication.mockResolvedValue(mockApprovedApp);

      const result = await applicationService.approveApplication('token', 'app-123', {
        approvedAmount: 25000,
        interestRate: 5.99,
        term: 60,
      });

      expect(result.status).toBe('APPROVED');
    });
  });

  describe('getApplicationStats', () => {
    it('should return application statistics [REQ-011]', async () => {
      const mockStats = {
        total: 1500,
        byStatus: {
          DRAFT: 100,
          PENDING: 200,
          APPROVED: 900,
          DECLINED: 250,
          WITHDRAWN: 50,
        },
        byProduct: {
          PERSONAL_LOAN: 600,
          MORTGAGE: 400,
          AUTO_LOAN: 350,
          CREDIT_CARD: 150,
        },
        approvalRate: 0.72,
        averageAmount: 35000,
        averageProcessingTime: 48,
      };

      mockRiskAssessmentClient.getApplicationStats.mockResolvedValue(mockStats);

      const result = await applicationService.getApplicationStats('token');

      expect(result.approvalRate).toBe(0.72);
      expect(result.total).toBe(1500);
    });
  });
});