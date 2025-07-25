import type { 
  ProductType, 
  RiskLevel, 
  Consumer,
  CreditReport, 
  Account 
} from '../domain-types/index.js';
import { RiskAssessment } from '../models/RiskAssessment.js';
import { logger } from '../utils/logger.js';
import { generateRiskAssessmentId } from '../utils/idGenerator.js';

export class RiskCalculationService {
  private readonly CREDIT_WEIGHT = 0.6;
  private readonly RELATIONSHIP_WEIGHT = 0.4;

  public calculateRisk(
    consumer: Consumer,
    creditReport: CreditReport,
    accounts: Account[],
    productType: ProductType
  ): RiskAssessment {
    logger.info('Calculating risk', { consumerId: consumer.id, productType });

    // Calculate base scores
    const creditScore = this.normalizeCreditScore(creditReport.creditScore);
    const bankRelationshipScore = this.calculateBankRelationshipScore(accounts);
    
    // Apply weights
    let baseScore = (creditScore * this.CREDIT_WEIGHT) + 
                   (bankRelationshipScore * this.RELATIONSHIP_WEIGHT);
    
    // Apply overrides
    const overrides: string[] = [];
    baseScore = this.applyOverrideRules(baseScore, creditReport, accounts, overrides);
    
    // Apply product-specific adjustments
    baseScore = this.applyProductSpecificRules(baseScore, productType, creditReport, accounts);
    
    // Map to 1-5 scale
    const riskScore = this.mapToRiskScore(baseScore);
    const riskLevel = this.mapToRiskLevel(riskScore);
    
    const assessment = new RiskAssessment();
    assessment.id = generateRiskAssessmentId();
    assessment.consumerId = consumer.id;
    assessment.productType = productType;
    assessment.riskScore = riskScore;
    assessment.riskLevel = riskLevel;
    assessment.factors = {
      creditScore: creditReport.creditScore,
      creditScoreWeight: this.CREDIT_WEIGHT,
      bankRelationshipScore: Math.round(bankRelationshipScore),
      bankRelationshipWeight: this.RELATIONSHIP_WEIGHT,
      overrides
    };
    assessment.assessmentDate = new Date();
    assessment.expiryDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000); // 90 days
    assessment.createdBy = 'system';
    
    return assessment;
  }

  private normalizeCreditScore(creditScore: number): number {
    // Normalize credit score from 300-850 range to 0-100
    const normalized = ((creditScore - 300) / 550) * 100;
    return Math.max(0, Math.min(100, normalized));
  }

  private calculateBankRelationshipScore(accounts: Account[]): number {
    if (accounts.length === 0) {
      return 0; // No relationship
    }
    
    // Account age: 25%
    const oldestAccount = accounts.reduce((oldest, account) => {
      const accountAge = Date.now() - account.openedDate.getTime();
      const oldestAge = Date.now() - oldest.openedDate.getTime();
      return accountAge > oldestAge ? account : oldest;
    });
    const ageMonths = (Date.now() - oldestAccount.openedDate.getTime()) / (30 * 24 * 60 * 60 * 1000);
    const ageScore = Math.min(ageMonths / 120, 1.0) * 25; // Max at 10 years
    
    // Payment history: 35%
    const totalMissedPayments = accounts.reduce((sum, acc) => sum + acc.missedPayments, 0);
    let paymentScore: number;
    if (totalMissedPayments === 0) {
      paymentScore = 35;
    } else if (totalMissedPayments <= 2) {
      paymentScore = 25;
    } else if (totalMissedPayments <= 5) {
      paymentScore = 15;
    } else {
      paymentScore = 5;
    }
    
    // Total relationship value: 20%
    const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
    const balanceScore = Math.min(Math.log10(Math.max(totalBalance, 1)) / 6, 1.0) * 20; // Log scale, max at 1M
    
    // Product diversity: 20%
    const uniqueTypes = new Set(accounts.map(acc => acc.accountType)).size;
    const diversityScore = (uniqueTypes / 4) * 20; // Max 4 types
    
    return ageScore + paymentScore + balanceScore + diversityScore;
  }

  private applyProductSpecificRules(
    baseScore: number,
    productType: ProductType,
    creditReport: CreditReport,
    accounts: Account[]
  ): number {
    let adjustedScore = baseScore;
    
    switch (productType) {
      case 'CREDIT_CARD':
        // Credit utilization matters more for credit cards
        if (creditReport.creditUtilization > 0.7) {
          adjustedScore *= 0.75; // 25% penalty for high utilization
        } else if (creditReport.creditUtilization > 0.5) {
          adjustedScore *= 0.9; // 10% penalty for moderate utilization
        }
        break;
        
      case 'MORTGAGE': {
        // Stable income and savings matter more
        const savingsAccounts = accounts.filter(acc => acc.accountType === 'SAVINGS');
        const totalSavings = savingsAccounts.reduce((sum, acc) => sum + acc.balance, 0);
        if (totalSavings < 10000) {
          adjustedScore *= 0.9; // 10% penalty for low savings
        }
        break;
      }
        
      case 'AUTO_LOAN':
        // Check for previous auto loan history
        if (creditReport.accountsInGoodStanding < 3) {
          adjustedScore *= 0.95; // 5% penalty for limited credit history
        }
        break;
        
      case 'PERSONAL_LOAN':
        // Unsecured loans have higher base risk
        adjustedScore *= 0.85; // 15% penalty for unsecured nature
        break;
    }
    
    return adjustedScore;
  }

  private applyOverrideRules(
    score: number,
    creditReport: CreditReport,
    accounts: Account[],
    overrides: string[]
  ): number {
    let adjustedScore = score;
    
    // Check for bankruptcy with FakeBank
    if (creditReport.bankruptcies && creditReport.bankruptcies.length > 0) {
      const hasFakeBankBankruptcy = creditReport.bankruptcies.some(
        b => b.creditors && b.creditors.includes('FakeBank')
      );
      if (hasFakeBankBankruptcy) {
        overrides.push('BANKRUPTCY_WITH_FAKEBANK');
        return 0; // Will map to risk score 5
      }
    }
    
    // Check for excessive missed payments
    const totalMissedPayments = accounts.reduce((sum, acc) => sum + acc.missedPayments, 0);
    if (totalMissedPayments > 3) {
      overrides.push('EXCESSIVE_MISSED_PAYMENTS');
      adjustedScore = Math.max(0, adjustedScore - 20); // Significant penalty
    }
    
    // Check DTI (simplified - would need income data in real implementation)
    const totalDebt = creditReport.totalDebt;
    const estimatedIncome = accounts
      .filter(acc => acc.accountType === 'CHECKING')
      .reduce((max, acc) => Math.max(max, acc.balance), 0) * 12; // Very rough estimate
    
    if (estimatedIncome > 0 && totalDebt / estimatedIncome > 0.5) {
      overrides.push('HIGH_DTI');
      adjustedScore = Math.max(0, adjustedScore - 20);
    }
    
    // Check for perfect history
    if (creditReport.creditScore >= 800 && 
        creditReport.accountsDelinquent === 0 &&
        totalMissedPayments === 0 &&
        accounts.some(acc => (Date.now() - acc.openedDate.getTime()) > 5 * 365 * 24 * 60 * 60 * 1000)) {
      overrides.push('PERFECT_HISTORY');
      adjustedScore = Math.min(100, adjustedScore + 20); // Bonus for perfect history
    }
    
    return adjustedScore;
  }

  private mapToRiskScore(normalizedScore: number): number {
    // Map 0-100 score to 1-5 risk scale with industry distribution
    // Note: Lower normalized scores = higher risk
    if (normalizedScore >= 80) { return 1; }    // 10% - Very Low Risk
    if (normalizedScore >= 65) { return 2; }    // 30% - Low Risk
    if (normalizedScore >= 40) { return 3; }    // 35% - Medium Risk
    if (normalizedScore >= 25) { return 4; }    // 15% - High Risk
    return 5;                                // 10% - Very High Risk
  }
  
  private mapToRiskLevel(riskScore: number): RiskLevel {
    switch (riskScore) {
      case 1: return 'VERY_LOW';
      case 2: return 'LOW';
      case 3: return 'MEDIUM';
      case 4: return 'HIGH';
      case 5: return 'VERY_HIGH';
      default: return 'MEDIUM';
    }
  }

}