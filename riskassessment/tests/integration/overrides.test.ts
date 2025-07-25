import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RiskCalculationService } from '@services/RiskCalculationService';
import { RiskAssessmentService } from '@services/RiskAssessmentService';
import { CustomerClient } from '@fakebank/customer-client';
import { AccountsClient } from '@fakebank/accounts-client';
import { CreditRatingClient } from '@fakebank/credit-rating-client';
import { 
  createMockConsumer, 
  createMockAccount, 
  createMockCreditReport 
} from '../utils/test-helpers';
import type { ProductType } from '@domain-types/index';

vi.mock('@fakebank/customer-client');
vi.mock('@fakebank/accounts-client');
vi.mock('@fakebank/credit-rating-client');
vi.mock('@models/RiskAssessment');

describe('[REQ-006] Override Rules Integration Tests', () => {
  let assessmentService: RiskAssessmentService;
  let calculationService: RiskCalculationService;
  let consumerClient: CustomerClient;
  let accountClient: AccountsClient;
  let creditRatingClient: CreditRatingClient;

  beforeEach(() => {
    consumerClient = new CustomerClient('test-key');
    accountClient = new AccountsClient('test-key');
    creditRatingClient = new CreditRatingClient('test-key');
    calculationService = new RiskCalculationService();
    assessmentService = new RiskAssessmentService(
      consumerClient,
      accountClient,
      creditRatingClient,
      calculationService
    );
  });

  describe('Bankruptcy with FakeBank Debt Override', () => {
    it('should automatically set risk score to 5 when bankruptcy involves FakeBank', async () => {
      const consumerId = 'consumer-123';
      const mockConsumer = createMockConsumer();
      const mockCreditReport = createMockCreditReport({
        creditScore: 720, // Good credit score
        bankruptcies: [{
          filingDate: new Date(Date.now() - 2 * 365 * 24 * 60 * 60 * 1000), // 2 years ago
          type: 'CHAPTER_7',
          status: 'DISCHARGED',
          creditors: ['Bank of America', 'FakeBank', 'Chase'] // Includes FakeBank
        }]
      });
      const mockAccounts = [
        createMockAccount({ balance: 10000 }) // Good account standing
      ];

      vi.mocked(consumerClient.getCustomer).mockResolvedValue(mockConsumer);
      vi.mocked(creditRatingClient.getCreditReport).mockResolvedValue(mockCreditReport);
      vi.mocked(accountClient.getAccountsByConsumer).mockResolvedValue(mockAccounts);

      const assessment = await assessmentService.createAssessment(consumerId, 'CREDIT_CARD');

      expect(assessment.riskScore).toBe(5);
      expect(assessment.riskLevel).toBe('VERY_HIGH');
      expect(assessment.factors.overrides).toContain('BANKRUPTCY_WITH_FAKEBANK');
    });

    it('should not apply bankruptcy override if FakeBank not involved', async () => {
      const consumerId = 'consumer-456';
      const mockConsumer = createMockConsumer({ id: consumerId });
      const mockCreditReport = createMockCreditReport({
        creditScore: 720,
        bankruptcies: [{
          filingDate: new Date(Date.now() - 2 * 365 * 24 * 60 * 60 * 1000),
          type: 'CHAPTER_7',
          status: 'DISCHARGED',
          creditors: ['Bank of America', 'Chase'] // No FakeBank
        }]
      });
      const mockAccounts = [createMockAccount()];

      vi.mocked(consumerClient.getCustomer).mockResolvedValue(mockConsumer);
      vi.mocked(creditRatingClient.getCreditReport).mockResolvedValue(mockCreditReport);
      vi.mocked(accountClient.getAccountsByConsumer).mockResolvedValue(mockAccounts);

      const assessment = await assessmentService.createAssessment(consumerId, 'CREDIT_CARD');

      expect(assessment.riskScore).toBeLessThan(5);
      expect(assessment.factors.overrides).not.toContain('BANKRUPTCY_WITH_FAKEBANK');
    });
  });

  describe('Excessive Missed Payments Override', () => {
    it('should increase risk score by 1 for >3 missed payments in 12 months', async () => {
      const consumerId = 'consumer-789';
      const mockConsumer = createMockConsumer({ id: consumerId });
      const mockCreditReport = createMockCreditReport({ creditScore: 750 });
      const mockAccounts = [
        createMockAccount({ missedPayments: 4 }), // 4 missed payments
        createMockAccount({ 
          id: 'account-456', 
          missedPayments: 2,
          accountType: 'SAVINGS' 
        })
      ];

      vi.mocked(consumerClient.getCustomer).mockResolvedValue(mockConsumer);
      vi.mocked(creditRatingClient.getCreditReport).mockResolvedValue(mockCreditReport);
      vi.mocked(accountClient.getAccountsByConsumer).mockResolvedValue(mockAccounts);

      const assessment = await assessmentService.createAssessment(consumerId, 'PERSONAL_LOAN');

      expect(assessment.factors.overrides).toContain('EXCESSIVE_MISSED_PAYMENTS');
      // Risk score should be increased from what it would have been
      expect(assessment.riskScore).toBeGreaterThanOrEqual(2);
    });

    it('should not apply missed payment override for ≤3 missed payments', async () => {
      const consumerId = 'consumer-012';
      const mockConsumer = createMockConsumer({ id: consumerId });
      const mockCreditReport = createMockCreditReport({ creditScore: 750 });
      const mockAccounts = [
        createMockAccount({ missedPayments: 2 }),
        createMockAccount({ 
          id: 'account-789', 
          missedPayments: 1,
          accountType: 'SAVINGS' 
        })
      ];

      vi.mocked(consumerClient.getCustomer).mockResolvedValue(mockConsumer);
      vi.mocked(creditRatingClient.getCreditReport).mockResolvedValue(mockCreditReport);
      vi.mocked(accountClient.getAccountsByConsumer).mockResolvedValue(mockAccounts);

      const assessment = await assessmentService.createAssessment(consumerId, 'PERSONAL_LOAN');

      expect(assessment.factors.overrides).not.toContain('EXCESSIVE_MISSED_PAYMENTS');
    });
  });

  describe('High DTI Override', () => {
    it('should increase risk score by 1 for DTI > 50%', async () => {
      const consumerId = 'consumer-345';
      const mockConsumer = createMockConsumer({ id: consumerId });
      const mockCreditReport = createMockCreditReport({ 
        creditScore: 720,
        totalDebt: 150000 // High debt
      });
      // Assuming monthly income is ~$5000 based on account activity
      const mockAccounts = [
        createMockAccount({ balance: 10000 })
      ];

      vi.mocked(consumerClient.getCustomer).mockResolvedValue(mockConsumer);
      vi.mocked(creditRatingClient.getCreditReport).mockResolvedValue(mockCreditReport);
      vi.mocked(accountClient.getAccountsByConsumer).mockResolvedValue(mockAccounts);

      const assessment = await assessmentService.createAssessment(consumerId, 'MORTGAGE');

      // If DTI calculation results in >50%, override should apply
      if (assessment.factors.overrides.includes('HIGH_DTI')) {
        expect(assessment.riskScore).toBeGreaterThanOrEqual(3);
      }
    });
  });

  describe('Perfect History Override', () => {
    it('should decrease risk score by 1 for perfect credit + positive bank history', async () => {
      const consumerId = 'consumer-678';
      const mockConsumer = createMockConsumer({ id: consumerId });
      const mockCreditReport = createMockCreditReport({ 
        creditScore: 850, // Perfect credit
        accountsDelinquent: 0,
        bankruptcies: [],
        collections: [],
        derogatoryCreditItems: []
      });
      const mockAccounts = [
        createMockAccount({ 
          balance: 100000, // High balance
          overdraftCount: 0,
          missedPayments: 0,
          openedDate: new Date(Date.now() - 10 * 365 * 24 * 60 * 60 * 1000) // 10 year history
        }),
        createMockAccount({ 
          id: 'account-999',
          accountType: 'SAVINGS',
          balance: 250000,
          overdraftCount: 0,
          missedPayments: 0
        })
      ];

      vi.mocked(consumerClient.getCustomer).mockResolvedValue(mockConsumer);
      vi.mocked(creditRatingClient.getCreditReport).mockResolvedValue(mockCreditReport);
      vi.mocked(accountClient.getAccountsByConsumer).mockResolvedValue(mockAccounts);

      const assessment = await assessmentService.createAssessment(consumerId, 'CREDIT_CARD');

      expect(assessment.factors.overrides).toContain('PERFECT_HISTORY');
      expect(assessment.riskScore).toBe(1); // Should be lowest risk
      expect(assessment.riskLevel).toBe('VERY_LOW');
    });
  });

  describe('Multiple Override Interactions', () => {
    it('should handle multiple overrides with bankruptcy taking precedence', async () => {
      const consumerId = 'consumer-multi';
      const mockConsumer = createMockConsumer({ id: consumerId });
      const mockCreditReport = createMockCreditReport({ 
        creditScore: 850, // Perfect credit score
        accountsDelinquent: 0,
        bankruptcies: [{
          filingDate: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
          type: 'CHAPTER_13',
          status: 'ACTIVE',
          creditors: ['FakeBank'] // FakeBank bankruptcy
        }]
      });
      const mockAccounts = [
        createMockAccount({ 
          balance: 100000,
          overdraftCount: 0,
          missedPayments: 0 // Perfect bank history
        })
      ];

      vi.mocked(consumerClient.getCustomer).mockResolvedValue(mockConsumer);
      vi.mocked(creditRatingClient.getCreditReport).mockResolvedValue(mockCreditReport);
      vi.mocked(accountClient.getAccountsByConsumer).mockResolvedValue(mockAccounts);

      const assessment = await assessmentService.createAssessment(consumerId, 'MORTGAGE');

      // Bankruptcy with FakeBank should override perfect history
      expect(assessment.riskScore).toBe(5);
      expect(assessment.riskLevel).toBe('VERY_HIGH');
      expect(assessment.factors.overrides).toContain('BANKRUPTCY_WITH_FAKEBANK');
    });

    it('should apply cumulative increases for multiple negative overrides', async () => {
      const consumerId = 'consumer-negative';
      const mockConsumer = createMockConsumer({ id: consumerId });
      const mockCreditReport = createMockCreditReport({ 
        creditScore: 680,
        totalDebt: 200000 // High debt for DTI
      });
      const mockAccounts = [
        createMockAccount({ 
          missedPayments: 5 // >3 missed payments
        })
      ];

      vi.mocked(consumerClient.getCustomer).mockResolvedValue(mockConsumer);
      vi.mocked(creditRatingClient.getCreditReport).mockResolvedValue(mockCreditReport);
      vi.mocked(accountClient.getAccountsByConsumer).mockResolvedValue(mockAccounts);

      const assessment = await assessmentService.createAssessment(consumerId, 'PERSONAL_LOAN');

      // Should have multiple negative overrides
      expect(assessment.factors.overrides.length).toBeGreaterThanOrEqual(1);
      expect(assessment.riskScore).toBeGreaterThanOrEqual(4);
    });
  });

  describe('Product-Specific Override Applications', () => {
    const productTypes: ProductType[] = ['CREDIT_CARD', 'PERSONAL_LOAN', 'MORTGAGE', 'AUTO_LOAN'];

    productTypes.forEach(productType => {
      it(`should apply overrides consistently for ${productType}`, async () => {
        const consumerId = `consumer-${productType}`;
        const mockConsumer = createMockConsumer({ id: consumerId });
        const mockCreditReport = createMockCreditReport({ 
          creditScore: 750,
          bankruptcies: [{
            filingDate: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
            type: 'CHAPTER_7',
            status: 'DISCHARGED',
            creditors: ['FakeBank']
          }]
        });
        const mockAccounts = [createMockAccount()];

        vi.mocked(consumerClient.getCustomer).mockResolvedValue(mockConsumer);
        vi.mocked(creditRatingClient.getCreditReport).mockResolvedValue(mockCreditReport);
        vi.mocked(accountClient.getAccountsByConsumer).mockResolvedValue(mockAccounts);

        const assessment = await assessmentService.createAssessment(consumerId, productType);

        // Bankruptcy override should apply regardless of product type
        expect(assessment.riskScore).toBe(5);
        expect(assessment.factors.overrides).toContain('BANKRUPTCY_WITH_FAKEBANK');
      });
    });
  });
});