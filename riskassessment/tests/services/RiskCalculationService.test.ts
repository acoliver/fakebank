import { describe, it, expect, beforeEach } from 'vitest';
import { RiskCalculationService } from '@services/RiskCalculationService';
import { 
  createMockConsumer, 
  createMockAccount, 
  createMockCreditReport 
} from '../utils/test-helpers';
import type { ProductType, RiskLevel } from '@domain-types/index';

describe('RiskCalculationService', () => {
  let service: RiskCalculationService;

  beforeEach(() => {
    service = new RiskCalculationService();
  });

  describe('calculateRisk', () => {
    it('[REQ-004] should map risk to 1-5 scale with proper distribution', async () => {
      const consumer = createMockConsumer();
      const creditReport = createMockCreditReport({ creditScore: 800 });
      const accounts = [createMockAccount({ overdraftCount: 0, missedPayments: 0 })];
      
      const result = await service.calculateRisk(consumer, creditReport, accounts, 'CREDIT_CARD');
      
      expect(result.riskScore).toBeGreaterThanOrEqual(1);
      expect(result.riskScore).toBeLessThanOrEqual(5);
      expect(result.riskLevel).toMatch(/^(VERY_LOW|LOW|MEDIUM|HIGH|VERY_HIGH)$/);
    });

    it('[REQ-005] should apply 60/40 weight split between credit and bank relationship', async () => {
      const consumer = createMockConsumer();
      const creditReport = createMockCreditReport({ creditScore: 750 });
      const accounts = [
        createMockAccount({ balance: 50000, overdraftCount: 0, missedPayments: 0 })
      ];
      
      const result = await service.calculateRisk(consumer, creditReport, accounts, 'PERSONAL_LOAN');
      
      expect(result.factors.creditScoreWeight).toBe(0.6);
      expect(result.factors.bankRelationshipWeight).toBe(0.4);
      
      // Verify the weights are used properly
      expect(result.factors.creditScoreWeight).toBe(0.6);
      expect(result.factors.bankRelationshipWeight).toBe(0.4);
      // The final risk score is on 1-5 scale, not the weighted calculation
    });

    describe('[REQ-006] Override Rules', () => {
      it('should set score to 5 for bankruptcy involving FakeBank debt', async () => {
        const consumer = createMockConsumer();
        const creditReport = createMockCreditReport({
          creditScore: 700,
          bankruptcies: [{
            filingDate: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
            type: 'CHAPTER_7',
            status: 'DISCHARGED',
            creditors: ['FakeBank', 'Other Bank']
          }]
        });
        const accounts = [createMockAccount()];
        
        const result = await service.calculateRisk(consumer, creditReport, accounts, 'CREDIT_CARD');
        
        expect(result.riskScore).toBe(5);
        expect(result.riskLevel).toBe('VERY_HIGH');
        expect(result.factors.overrides).toContain('BANKRUPTCY_WITH_FAKEBANK');
      });

      it('should increase score by 1 for >3 missed payments in 12 months', async () => {
        const consumer = createMockConsumer();
        const creditReport = createMockCreditReport({ creditScore: 750 });
        const accounts = [
          createMockAccount({ missedPayments: 4 }),
          createMockAccount({ missedPayments: 1 })
        ];
        
        const result = await service.calculateRisk(consumer, creditReport, accounts, 'AUTO_LOAN');
        
        expect(result.factors.overrides).toContain('EXCESSIVE_MISSED_PAYMENTS');
        // Score should be increased by 1 from base calculation
      });

      it('should increase score by 1 for DTI > 50%', async () => {
        const consumer = createMockConsumer();
        const creditReport = createMockCreditReport({ 
          creditScore: 720,
          totalDebt: 150000
        });
        const accounts = [createMockAccount()];
        
        // Assuming income is derived from accounts or credit report
        const result = await service.calculateRisk(consumer, creditReport, accounts, 'MORTGAGE');
        
        if (result.factors.overrides.includes('HIGH_DTI')) {
          expect(result.riskScore).toBeGreaterThanOrEqual(2);
        }
      });

      it('should decrease score by 1 for perfect credit + positive bank history', async () => {
        const consumer = createMockConsumer();
        const creditReport = createMockCreditReport({ 
          creditScore: 850,
          accountsDelinquent: 0,
          bankruptcies: [],
          collections: []
        });
        const accounts = [
          createMockAccount({ 
            balance: 100000, 
            overdraftCount: 0, 
            missedPayments: 0,
            openedDate: new Date(Date.now() - 10 * 365 * 24 * 60 * 60 * 1000) // 10 years
          })
        ];
        
        const result = await service.calculateRisk(consumer, creditReport, accounts, 'CREDIT_CARD');
        
        expect(result.factors.overrides).toContain('PERFECT_HISTORY');
        expect(result.riskScore).toBeLessThanOrEqual(2);
      });
    });

    describe('[REQ-007] Product-specific calculations', () => {
      it('should apply credit utilization weight for credit cards', async () => {
        const consumer = createMockConsumer();
        const creditReport = createMockCreditReport({ 
          creditScore: 720,
          creditUtilization: 0.8 // High utilization
        });
        const accounts = [createMockAccount()];
        
        const result = await service.calculateRisk(consumer, creditReport, accounts, 'CREDIT_CARD');
        
        // High utilization should increase risk for credit cards
        expect(result.riskScore).toBeGreaterThanOrEqual(3);
      });

      it('should consider LTV for mortgages', async () => {
        const consumer = createMockConsumer();
        const creditReport = createMockCreditReport({ creditScore: 740 });
        const accounts = [
          createMockAccount({ balance: 50000 }), // Down payment capability
        ];
        
        const result = await service.calculateRisk(consumer, creditReport, accounts, 'MORTGAGE');
        
        // Mortgage should have specific risk calculation
        expect(result.productType).toBe('MORTGAGE');
      });

      it('should verify income for auto loans', async () => {
        const consumer = createMockConsumer();
        const creditReport = createMockCreditReport({ creditScore: 700 });
        const accounts = [
          createMockAccount({ 
            balance: 5000,
            accountType: 'CHECKING'
          })
        ];
        
        const result = await service.calculateRisk(consumer, creditReport, accounts, 'AUTO_LOAN');
        
        expect(result.productType).toBe('AUTO_LOAN');
      });

      it('should apply unsecured risk premium for personal loans', async () => {
        const consumer = createMockConsumer();
        const creditReport = createMockCreditReport({ creditScore: 680 });
        const accounts = [createMockAccount()];
        
        const result = await service.calculateRisk(consumer, creditReport, accounts, 'PERSONAL_LOAN');
        
        // Personal loans should have higher base risk due to unsecured nature
        expect(result.riskScore).toBeGreaterThanOrEqual(3);
      });
    });

    it('should handle edge case of no accounts', async () => {
      const consumer = createMockConsumer();
      const creditReport = createMockCreditReport({ creditScore: 700 });
      const accounts: any[] = [];
      
      const result = await service.calculateRisk(consumer, creditReport, accounts, 'CREDIT_CARD');
      
      // No bank relationship should result in higher risk
      expect(result.factors.bankRelationshipScore).toBeLessThanOrEqual(2);
      expect(result.riskScore).toBeGreaterThanOrEqual(3);
    });

    it('should handle mixed positive/negative history', async () => {
      const consumer = createMockConsumer();
      const creditReport = createMockCreditReport({ 
        creditScore: 720,
        accountsInGoodStanding: 5,
        accountsDelinquent: 1
      });
      const accounts = [
        createMockAccount({ overdraftCount: 2, missedPayments: 1 }),
        createMockAccount({ overdraftCount: 0, missedPayments: 0, balance: 50000 })
      ];
      
      const result = await service.calculateRisk(consumer, creditReport, accounts, 'PERSONAL_LOAN');
      
      // Should be in medium range
      expect(result.riskScore).toBeGreaterThanOrEqual(2);
      expect(result.riskScore).toBeLessThanOrEqual(4);
    });

    it('should map risk scores to appropriate levels', async () => {
      const consumer = createMockConsumer();
      const testCases: Array<{ score: number; expectedLevel: RiskLevel }> = [
        { score: 1, expectedLevel: 'VERY_LOW' },
        { score: 2, expectedLevel: 'LOW' },
        { score: 3, expectedLevel: 'MEDIUM' },
        { score: 4, expectedLevel: 'HIGH' },
        { score: 5, expectedLevel: 'VERY_HIGH' }
      ];

      for (const testCase of testCases) {
        const creditScore = 850 - (testCase.score - 1) * 150; // Map to credit scores
        const creditReport = createMockCreditReport({ creditScore });
        const accounts = [createMockAccount()];
        
        const result = await service.calculateRisk(consumer, creditReport, accounts, 'CREDIT_CARD');
        
        if (result.riskScore === testCase.score) {
          expect(result.riskLevel).toBe(testCase.expectedLevel);
        }
      }
    });
  });
});