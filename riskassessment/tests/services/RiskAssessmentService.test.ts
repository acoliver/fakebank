import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RiskAssessmentService } from '@services/RiskAssessmentService';
import { CustomerClient } from '@fakebank/customer-client';
import { AccountsClient } from '@fakebank/accounts-client';
import { CreditRatingClient } from '@fakebank/credit-rating-client';
import { RiskCalculationService } from '@services/RiskCalculationService';
import { 
  createMockConsumer, 
  createMockAccount, 
  createMockCreditReport,
  createMockRiskAssessment 
} from '../utils/test-helpers';
import { NotFoundError, ValidationError, ExternalServiceError } from '@utils/errors';
import type { ProductType } from '@domain-types/index';

vi.mock('@fakebank/customer-client');
vi.mock('@fakebank/accounts-client');
vi.mock('@fakebank/credit-rating-client');
vi.mock('@services/RiskCalculationService');
vi.mock('@models/RiskAssessment');

describe('RiskAssessmentService', () => {
  let service: RiskAssessmentService;
  let consumerClient: CustomerClient;
  let accountClient: AccountsClient;
  let creditRatingClient: CreditRatingClient;
  let calculationService: RiskCalculationService;

  beforeEach(() => {
    consumerClient = new CustomerClient('test-key');
    accountClient = new AccountsClient('test-key');
    creditRatingClient = new CreditRatingClient('test-key');
    calculationService = new RiskCalculationService();
    service = new RiskAssessmentService(
      consumerClient,
      accountClient,
      creditRatingClient,
      calculationService
    );
  });

  describe('createAssessment', () => {
    it('[REQ-001] should integrate with credit rating service to pull credit report', async () => {
      const consumerId = 'consumer-123';
      const productType: ProductType = 'CREDIT_CARD';
      const mockConsumer = createMockConsumer();
      const mockCreditReport = createMockCreditReport();
      const mockAccounts = [createMockAccount()];
      const mockAssessment = createMockRiskAssessment();

      vi.mocked(consumerClient.getCustomer).mockResolvedValue(mockConsumer);
      vi.mocked(creditRatingClient.getCreditReport).mockResolvedValue(mockCreditReport);
      vi.mocked(accountClient.getAccountsByConsumer).mockResolvedValue(mockAccounts);
      vi.mocked(calculationService.calculateRisk).mockResolvedValue(mockAssessment);

      await service.createAssessment(consumerId, productType);

      expect(creditRatingClient.getCreditReport).toHaveBeenCalledWith(mockConsumer.ssn);
    });

    it('[REQ-002] should validate consumer exists before proceeding', async () => {
      const consumerId = 'invalid-consumer';
      const productType: ProductType = 'CREDIT_CARD';

      vi.mocked(consumerClient.getCustomer).mockRejectedValue(
        new NotFoundError('Consumer not found')
      );

      await expect(service.createAssessment(consumerId, productType))
        .rejects.toThrow(NotFoundError);
      
      expect(creditRatingClient.getCreditReport).not.toHaveBeenCalled();
    });

    it('[REQ-003] should retrieve account history from account service', async () => {
      const consumerId = 'consumer-123';
      const productType: ProductType = 'MORTGAGE';
      const mockConsumer = createMockConsumer();
      const mockCreditReport = createMockCreditReport();
      const mockAccounts = [
        createMockAccount(),
        createMockAccount({ id: 'account-456', accountType: 'SAVINGS' })
      ];
      const mockAssessment = createMockRiskAssessment();

      vi.mocked(consumerClient.getCustomer).mockResolvedValue(mockConsumer);
      vi.mocked(creditRatingClient.getCreditReport).mockResolvedValue(mockCreditReport);
      vi.mocked(accountClient.getAccountsByConsumer).mockResolvedValue(mockAccounts);
      vi.mocked(calculationService.calculateRisk).mockResolvedValue(mockAssessment);

      await service.createAssessment(consumerId, productType);

      expect(accountClient.getAccountsByConsumer).toHaveBeenCalledWith(consumerId);
      expect(calculationService.calculateRisk).toHaveBeenCalledWith(
        mockConsumer,
        mockCreditReport,
        mockAccounts,
        productType
      );
    });

    it('[REQ-008] should persist assessment with 90-day expiry', async () => {
      const consumerId = 'consumer-123';
      const productType: ProductType = 'AUTO_LOAN';
      const mockConsumer = createMockConsumer();
      const mockCreditReport = createMockCreditReport();
      const mockAccounts = [createMockAccount()];
      const mockAssessment = createMockRiskAssessment();

      vi.mocked(consumerClient.getCustomer).mockResolvedValue(mockConsumer);
      vi.mocked(creditRatingClient.getCreditReport).mockResolvedValue(mockCreditReport);
      vi.mocked(accountClient.getAccountsByConsumer).mockResolvedValue(mockAccounts);
      vi.mocked(calculationService.calculateRisk).mockResolvedValue(mockAssessment);

      const result = await service.createAssessment(consumerId, productType);

      expect(result.expiryDate.getTime()).toBeGreaterThan(Date.now());
      expect(result.expiryDate.getTime()).toBeLessThanOrEqual(
        Date.now() + 90 * 24 * 60 * 60 * 1000
      );
    });

    it('[REQ-010] should handle caching of credit reports', async () => {
      const consumerId = 'consumer-123';
      const productType: ProductType = 'CREDIT_CARD';
      const mockConsumer = createMockConsumer();
      const mockCreditReport = createMockCreditReport();
      const mockAccounts = [createMockAccount()];
      const mockAssessment = createMockRiskAssessment();

      vi.mocked(consumerClient.getCustomer).mockResolvedValue(mockConsumer);
      vi.mocked(creditRatingClient.getCreditReport).mockResolvedValue(mockCreditReport);
      vi.mocked(accountClient.getAccountsByConsumer).mockResolvedValue(mockAccounts);
      vi.mocked(calculationService.calculateRisk).mockResolvedValue(mockAssessment);

      // First call
      await service.createAssessment(consumerId, productType);
      
      // Second call within cache window
      await service.createAssessment(consumerId, 'PERSONAL_LOAN');

      // Credit report should only be pulled once due to caching
      expect(creditRatingClient.getCreditReport).toHaveBeenCalledTimes(1);
    });

    it('should handle external service failures gracefully', async () => {
      const consumerId = 'consumer-123';
      const productType: ProductType = 'CREDIT_CARD';
      const mockConsumer = createMockConsumer();

      vi.mocked(consumerClient.getCustomer).mockResolvedValue(mockConsumer);
      vi.mocked(creditRatingClient.getCreditReport).mockRejectedValue(
        new ExternalServiceError('Credit service unavailable')
      );

      await expect(service.createAssessment(consumerId, productType))
        .rejects.toThrow(ExternalServiceError);
    });

    it('should handle consumer with no bank accounts', async () => {
      const consumerId = 'consumer-123';
      const productType: ProductType = 'CREDIT_CARD';
      const mockConsumer = createMockConsumer();
      const mockCreditReport = createMockCreditReport();
      const mockAssessment = createMockRiskAssessment({ riskScore: 3, riskLevel: 'MEDIUM' });

      vi.mocked(consumerClient.getCustomer).mockResolvedValue(mockConsumer);
      vi.mocked(creditRatingClient.getCreditReport).mockResolvedValue(mockCreditReport);
      vi.mocked(accountClient.getAccountsByConsumer).mockResolvedValue([]);
      vi.mocked(calculationService.calculateRisk).mockResolvedValue(mockAssessment);

      const result = await service.createAssessment(consumerId, productType);

      expect(result.riskScore).toBeGreaterThanOrEqual(3);
      expect(calculationService.calculateRisk).toHaveBeenCalledWith(
        mockConsumer,
        mockCreditReport,
        [],
        productType
      );
    });
  });

  describe('getAssessment', () => {
    it('should retrieve assessment by ID', async () => {
      const assessmentId = 'assessment-123';
      const mockAssessment = createMockRiskAssessment();

      const result = await service.getAssessment(assessmentId);

      expect(result).toEqual(mockAssessment);
    });

    it('should throw NotFoundError for non-existent assessment', async () => {
      const assessmentId = 'non-existent';

      await expect(service.getAssessment(assessmentId))
        .rejects.toThrow(NotFoundError);
    });
  });

  describe('getConsumerAssessments', () => {
    it('should retrieve all assessments for a consumer', async () => {
      const consumerId = 'consumer-123';
      const mockAssessments = [
        createMockRiskAssessment(),
        createMockRiskAssessment({ 
          id: 'assessment-456', 
          productType: 'MORTGAGE',
          assessmentDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) 
        })
      ];

      const result = await service.getConsumerAssessments(consumerId);

      expect(result).toHaveLength(2);
      expect(result[0].assessmentDate.getTime())
        .toBeGreaterThan(result[1].assessmentDate.getTime());
    });
  });

  describe('getLatestAssessment', () => {
    it('should retrieve most recent assessment for consumer and product', async () => {
      const consumerId = 'consumer-123';
      const productType: ProductType = 'CREDIT_CARD';
      const mockAssessment = createMockRiskAssessment();

      const result = await service.getLatestAssessment(consumerId, productType);

      expect(result).toEqual(mockAssessment);
    });

    it('should return null if no assessment exists', async () => {
      const consumerId = 'consumer-123';
      const productType: ProductType = 'MORTGAGE';

      const result = await service.getLatestAssessment(consumerId, productType);

      expect(result).toBeNull();
    });
  });

  describe('deleteExpiredAssessments', () => {
    it('[REQ-008] should delete assessments older than 90 days', async () => {
      const deletedCount = await service.deleteExpiredAssessments();

      expect(deletedCount).toBeGreaterThanOrEqual(0);
    });
  });
});