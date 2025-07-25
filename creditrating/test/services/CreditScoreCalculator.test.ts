import { describe, it, expect, beforeEach } from 'vitest';
import { CreditScoreCalculator } from '@services/CreditScoreCalculator';
import { Account } from '@models/Account';
import { PublicRecord } from '@models/PublicRecord';
import { Inquiry } from '@models/Inquiry';
import { AccountType, AccountStatus, PublicRecordType, PublicRecordStatus, InquiryType, PaymentStatus } from '@types';

describe('CreditScoreCalculator', () => {
  let calculator: CreditScoreCalculator;

  beforeEach(() => {
    calculator = new CreditScoreCalculator();
  });

  describe('calculateCreditScore', () => {
    it('should return score within FICO range', async () => {
      // REQ-008: Generate 500 test consumers with realistic credit score distribution (300-850 FICO range)
      const accounts: any[] = [];
      const publicRecords: any[] = [];
      const inquiries: any[] = [];

      const score = calculator.calculateCreditScore(accounts, publicRecords, inquiries);

      expect(score).toBeGreaterThanOrEqual(300);
      expect(score).toBeLessThanOrEqual(850);
    });

    it('should calculate higher score for good payment history', async () => {
      // REQ-015: Credit scores must be calculated using rule-based system reflecting payment history
      const goodPaymentHistory = JSON.stringify([
        { date: '2023-12-01', status: PaymentStatus.CURRENT },
        { date: '2023-11-01', status: PaymentStatus.CURRENT },
        { date: '2023-10-01', status: PaymentStatus.CURRENT },
        { date: '2023-09-01', status: PaymentStatus.CURRENT },
        { date: '2023-08-01', status: PaymentStatus.CURRENT },
        { date: '2023-07-01', status: PaymentStatus.CURRENT }
      ]);

      const accountsGood: any[] = [{
        type: AccountType.CREDIT_CARD,
        status: AccountStatus.OPEN,
        balance: 1000,
        creditLimit: 10000,
        openDate: new Date('2020-01-01'),
        paymentHistory: goodPaymentHistory
      }];

      const badPaymentHistory = JSON.stringify([
        { date: '2023-12-01', status: PaymentStatus.LATE_90 },
        { date: '2023-11-01', status: PaymentStatus.LATE_60 },
        { date: '2023-10-01', status: PaymentStatus.LATE_30 },
        { date: '2023-09-01', status: PaymentStatus.CURRENT },
        { date: '2023-08-01', status: PaymentStatus.LATE_30 },
        { date: '2023-07-01', status: PaymentStatus.LATE_60 }
      ]);

      const accountsBad: any[] = [{
        type: AccountType.CREDIT_CARD,
        status: AccountStatus.OPEN,
        balance: 1000,
        creditLimit: 10000,
        openDate: new Date('2020-01-01'),
        paymentHistory: badPaymentHistory
      }];

      const scoreGood = calculator.calculateCreditScore(accountsGood, [], []);
      const scoreBad = calculator.calculateCreditScore(accountsBad, [], []);

      expect(scoreGood).toBeGreaterThan(scoreBad);
      expect(scoreGood - scoreBad).toBeGreaterThan(100); // Significant difference
    });

    it('should calculate lower score for high credit utilization', async () => {
      // REQ-015: Credit utilization affects score
      const lowUtilization: any[] = [{
        type: AccountType.CREDIT_CARD,
        status: AccountStatus.OPEN,
        balance: 500,
        creditLimit: 10000,
        openDate: new Date('2020-01-01')
      }];

      const highUtilization: any[] = [{
        type: AccountType.CREDIT_CARD,
        status: AccountStatus.OPEN,
        balance: 9500,
        creditLimit: 10000,
        openDate: new Date('2020-01-01')
      }];

      const scoreLow = calculator.calculateCreditScore(lowUtilization, [], []);
      const scoreHigh = calculator.calculateCreditScore(highUtilization, [], []);

      expect(scoreLow).toBeGreaterThan(scoreHigh);
    });

    it('should reward longer credit history', async () => {
      // REQ-015: Account age affects score
      const newAccount: any[] = [{
        type: AccountType.CREDIT_CARD,
        status: AccountStatus.OPEN,
        balance: 1000,
        creditLimit: 5000,
        openDate: new Date('2023-01-01')
      }];

      const oldAccount: any[] = [{
        type: AccountType.CREDIT_CARD,
        status: AccountStatus.OPEN,
        balance: 1000,
        creditLimit: 5000,
        openDate: new Date('2010-01-01')
      }];

      const scoreNew = calculator.calculateCreditScore(newAccount, [], []);
      const scoreOld = calculator.calculateCreditScore(oldAccount, [], []);

      expect(scoreOld).toBeGreaterThan(scoreNew);
    });

    it('should reward diverse credit mix', async () => {
      // REQ-015: Credit mix affects score
      const singleType: any[] = [
        {
          type: AccountType.CREDIT_CARD,
          status: AccountStatus.OPEN,
          balance: 1000,
          creditLimit: 5000,
          openDate: new Date('2020-01-01')
        },
        {
          type: AccountType.CREDIT_CARD,
          status: AccountStatus.OPEN,
          balance: 2000,
          creditLimit: 10000,
          openDate: new Date('2021-01-01')
        }
      ];

      const diverseTypes: any[] = [
        {
          type: AccountType.CREDIT_CARD,
          status: AccountStatus.OPEN,
          balance: 1000,
          creditLimit: 5000,
          openDate: new Date('2020-01-01')
        },
        {
          type: AccountType.AUTO_LOAN,
          status: AccountStatus.OPEN,
          balance: 15000,
          creditLimit: 25000,
          openDate: new Date('2021-01-01')
        },
        {
          type: AccountType.MORTGAGE,
          status: AccountStatus.OPEN,
          balance: 200000,
          creditLimit: 250000,
          openDate: new Date('2019-01-01')
        }
      ];

      const scoreSingle = calculator.calculateCreditScore(singleType, [], []);
      const scoreDiverse = calculator.calculateCreditScore(diverseTypes, [], []);

      expect(scoreDiverse).toBeGreaterThan(scoreSingle);
    });

    it('should penalize recent hard inquiries', async () => {
      // REQ-015: New credit/inquiries affect score
      const noInquiries: any[] = [];
      
      const recentInquiries: any[] = [
        {
          type: InquiryType.HARD,
          date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // 30 days ago
        },
        {
          type: InquiryType.HARD,
          date: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000) // 60 days ago
        },
        {
          type: InquiryType.HARD,
          date: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) // 90 days ago
        }
      ];

      const accounts: any[] = [{
        type: AccountType.CREDIT_CARD,
        status: AccountStatus.OPEN,
        balance: 1000,
        creditLimit: 5000,
        openDate: new Date('2020-01-01')
      }];

      const scoreNoInquiries = calculator.calculateCreditScore(accounts, [], noInquiries);
      const scoreWithInquiries = calculator.calculateCreditScore(accounts, [], recentInquiries);

      expect(scoreNoInquiries).toBeGreaterThan(scoreWithInquiries);
    });

    it('should heavily penalize public records', async () => {
      // REQ-015: Public records reduce score
      const noRecords: any[] = [];
      
      const withBankruptcy: any[] = [{
        type: PublicRecordType.BANKRUPTCY_CHAPTER_7,
        filingDate: new Date('2022-01-01'),
        status: PublicRecordStatus.DISCHARGED
      }];

      const withTaxLien: any[] = [{
        type: PublicRecordType.TAX_LIEN,
        filingDate: new Date('2021-01-01'),
        amount: 10000,
        status: PublicRecordStatus.ACTIVE
      }];

      const accounts: any[] = [{
        type: AccountType.CREDIT_CARD,
        status: AccountStatus.OPEN,
        balance: 1000,
        creditLimit: 5000,
        openDate: new Date('2020-01-01')
      }];

      const scoreClean = calculator.calculateCreditScore(accounts, noRecords, []);
      const scoreBankruptcy = calculator.calculateCreditScore(accounts, withBankruptcy, []);
      const scoreTaxLien = calculator.calculateCreditScore(accounts, withTaxLien, []);

      expect(scoreClean).toBeGreaterThan(scoreBankruptcy);
      expect(scoreClean).toBeGreaterThan(scoreTaxLien);
      expect(scoreClean - scoreBankruptcy).toBeGreaterThan(150); // Major penalty
    });

    it('should handle accounts with no payment history', async () => {
      const accounts: any[] = [{
        type: AccountType.STUDENT_LOAN,
        status: AccountStatus.OPEN,
        balance: 25000,
        creditLimit: 30000,
        openDate: new Date('2022-01-01'),
        paymentHistory: undefined
      }];

      const score = calculator.calculateCreditScore(accounts, [], []);

      expect(score).toBeGreaterThanOrEqual(300);
      expect(score).toBeLessThanOrEqual(850);
    });

    it('should handle mixed account statuses', async () => {
      const accounts: any[] = [
        {
          type: AccountType.CREDIT_CARD,
          status: AccountStatus.OPEN,
          balance: 1000,
          creditLimit: 5000,
          openDate: new Date('2020-01-01')
        },
        {
          type: AccountType.AUTO_LOAN,
          status: AccountStatus.CLOSED,
          balance: 0,
          creditLimit: 20000,
          openDate: new Date('2018-01-01'),
          closeDate: new Date('2023-01-01')
        },
        {
          type: AccountType.PERSONAL_LOAN,
          status: AccountStatus.CHARGED_OFF,
          balance: 5000,
          creditLimit: 5000,
          openDate: new Date('2021-01-01')
        }
      ];

      const score = calculator.calculateCreditScore(accounts, [], []);

      expect(score).toBeGreaterThanOrEqual(300);
      expect(score).toBeLessThanOrEqual(850);
      expect(score).toBeLessThan(650); // Should be lower due to charged-off account
    });

    it('should calculate consistent scores for same data', async () => {
      // REQ-007: Consistent score for same SSN
      const accounts: any[] = [{
        type: AccountType.CREDIT_CARD,
        status: AccountStatus.OPEN,
        balance: 2500,
        creditLimit: 10000,
        openDate: new Date('2019-01-01'),
        paymentHistory: JSON.stringify([
          { date: '2023-12-01', status: PaymentStatus.CURRENT },
          { date: '2023-11-01', status: PaymentStatus.CURRENT }
        ])
      }];

      const publicRecords: any[] = [];
      const inquiries: any[] = [];

      const score1 = calculator.calculateCreditScore(accounts, publicRecords, inquiries);
      const score2 = calculator.calculateCreditScore(accounts, publicRecords, inquiries);

      expect(score1).toBe(score2);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty credit history', async () => {
      const score = calculator.calculateCreditScore([], [], []);

      expect(score).toBeGreaterThanOrEqual(300);
      expect(score).toBeLessThanOrEqual(850);
    });

    it('should handle very old accounts', async () => {
      const accounts: any[] = [{
        type: AccountType.CREDIT_CARD,
        status: AccountStatus.OPEN,
        balance: 100,
        creditLimit: 1000,
        openDate: new Date('1990-01-01')
      }];

      const score = calculator.calculateCreditScore(accounts, [], []);

      expect(score).toBeGreaterThanOrEqual(300);
      expect(score).toBeLessThanOrEqual(850);
    });

    it('should cap score at 850 even with perfect history', async () => {
      const perfectAccounts: any[] = [];
      // Create 10 perfect accounts
      for (let i = 0; i < 10; i++) {
        perfectAccounts.push({
          type: AccountType.CREDIT_CARD,
          status: AccountStatus.OPEN,
          balance: 10,
          creditLimit: 10000,
          openDate: new Date('2000-01-01'),
          paymentHistory: JSON.stringify(
            Array(120).fill({ status: PaymentStatus.CURRENT })
          )
        });
      }

      const score = calculator.calculateCreditScore(perfectAccounts, [], []);

      expect(score).toBe(850);
    });

    it('should floor score at 300 even with terrible history', async () => {
      const terribleAccounts: any[] = [
        {
          type: AccountType.CREDIT_CARD,
          status: AccountStatus.CHARGE_OFF,
          balance: 10000,
          creditLimit: 10000,
          openDate: new Date('2023-01-01')
        }
      ];

      const terribleRecords: any[] = [
        {
          type: PublicRecordType.BANKRUPTCY_CHAPTER_7,
          filingDate: new Date('2023-01-01'),
          status: PublicRecordStatus.FILED
        },
        {
          type: PublicRecordType.TAX_LIEN,
          filingDate: new Date('2023-01-01'),
          amount: 50000,
          status: PublicRecordStatus.ACTIVE
        }
      ];

      const score = calculator.calculateCreditScore(terribleAccounts, terribleRecords, []);

      expect(score).toBe(300);
    });
  });
});