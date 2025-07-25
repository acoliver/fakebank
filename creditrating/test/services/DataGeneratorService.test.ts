import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Repository } from 'typeorm';
import { DataGeneratorService } from '@services/DataGeneratorService';
import { Consumer } from '@models/Consumer';
import { Account } from '@models/Account';
import { PublicRecord } from '@models/PublicRecord';
import { Inquiry } from '@models/Inquiry';
import { Employment } from '@models/Employment';
import { AccountType, AccountStatus, PublicRecordType, InquiryType } from '@types';

describe('DataGeneratorService', () => {
  let service: DataGeneratorService;
  let mockConsumerRepo: any;
  let mockAccountRepo: any;
  let mockPublicRecordRepo: any;
  let mockInquiryRepo: any;
  let mockEmploymentRepo: any;

  beforeEach(() => {
    mockConsumerRepo = {
      save: vi.fn(),
      count: vi.fn()
    };
    mockAccountRepo = {
      save: vi.fn()
    };
    mockPublicRecordRepo = {
      save: vi.fn()
    };
    mockInquiryRepo = {
      save: vi.fn()
    };
    mockEmploymentRepo = {
      save: vi.fn()
    };

    service = new DataGeneratorService(
      mockConsumerRepo,
      mockAccountRepo,
      mockPublicRecordRepo,
      mockInquiryRepo,
      mockEmploymentRepo
    );

    // Mock save to return the input
    mockConsumerRepo.save.mockImplementation((data: any) => Promise.resolve(data));
    mockAccountRepo.save.mockImplementation((data: any) => Promise.resolve(data));
    mockPublicRecordRepo.save.mockImplementation((data: any) => Promise.resolve(data));
    mockInquiryRepo.save.mockImplementation((data: any) => Promise.resolve(data));
    mockEmploymentRepo.save.mockImplementation((data: any) => Promise.resolve(data));
  });

  describe('generateTestData', () => {
    it('should generate exactly 500 consumers by default', async () => {
      // REQ-008: Generate 500 test consumers
      await service.generateTestData();

      expect(mockConsumerRepo.save).toHaveBeenCalledTimes(500);
    });

    it('should generate custom number of consumers', async () => {
      await service.generateTestData(100);

      expect(mockConsumerRepo.save).toHaveBeenCalledTimes(100);
    });

    it('should generate realistic credit score distribution', async () => {
      // REQ-008: Realistic credit score distribution (300-850 FICO range)
      const savedConsumers: any[] = [];
      mockConsumerRepo.save.mockImplementation((consumer: any) => {
        savedConsumers.push(consumer);
        return Promise.resolve(consumer);
      });

      await service.generateTestData(100);

      const scores = savedConsumers.map(c => c.creditScore);
      
      // All scores in valid range
      scores.forEach(score => {
        expect(score).toBeGreaterThanOrEqual(300);
        expect(score).toBeLessThanOrEqual(850);
      });

      // Check distribution (should have various ranges)
      const poor = scores.filter(s => s < 580).length;
      const fair = scores.filter(s => s >= 580 && s < 670).length;
      const good = scores.filter(s => s >= 670 && s < 740).length;
      const veryGood = scores.filter(s => s >= 740 && s < 800).length;
      const excellent = scores.filter(s => s >= 800).length;

      // Should have some in each category
      expect(poor).toBeGreaterThan(0);
      expect(fair).toBeGreaterThan(0);
      expect(good).toBeGreaterThan(0);
      expect(veryGood).toBeGreaterThan(0);
      expect(excellent).toBeGreaterThan(0);
    });

    it('should generate unique SSNs for each consumer', async () => {
      // REQ-007: SSN serves as primary key
      const savedConsumers: any[] = [];
      mockConsumerRepo.save.mockImplementation((consumer: any) => {
        savedConsumers.push(consumer);
        return Promise.resolve(consumer);
      });

      await service.generateTestData(50);

      const ssns = savedConsumers.map(c => c.ssn);
      const uniqueSsns = new Set(ssns);
      
      expect(uniqueSsns.size).toBe(50);
    });

    it('should generate diverse names', async () => {
      const savedConsumers: any[] = [];
      mockConsumerRepo.save.mockImplementation((consumer: any) => {
        savedConsumers.push(consumer);
        return Promise.resolve(consumer);
      });

      await service.generateTestData(20);

      const firstNames = new Set(savedConsumers.map(c => c.firstName));
      const lastNames = new Set(savedConsumers.map(c => c.lastName));

      // Should have variety in names
      expect(firstNames.size).toBeGreaterThan(5);
      expect(lastNames.size).toBeGreaterThan(5);
    });
  });

  describe('Account Generation', () => {
    it('should generate various account types', async () => {
      // REQ-011: Credit accounts must include: credit cards, auto loans, mortgages, student loans, personal loans
      const savedAccounts: any[] = [];
      mockAccountRepo.save.mockImplementation((accounts: any[]) => {
        savedAccounts.push(...accounts);
        return Promise.resolve(accounts);
      });

      await service.generateTestData(10);

      const accountTypes = savedAccounts.map(a => a.type);
      
      expect(accountTypes).toContain(AccountType.CREDIT_CARD);
      expect(accountTypes).toContain(AccountType.AUTO_LOAN);
      expect(accountTypes).toContain(AccountType.MORTGAGE);
      expect(accountTypes).toContain(AccountType.STUDENT_LOAN);
      expect(accountTypes).toContain(AccountType.PERSONAL_LOAN);
    });

    it('should generate accounts with payment history', async () => {
      // REQ-014: Payment history must show monthly status for each account
      const savedAccounts: any[] = [];
      mockAccountRepo.save.mockImplementation((accounts: any[]) => {
        savedAccounts.push(...accounts);
        return Promise.resolve(accounts);
      });

      await service.generateTestData(5);

      const accountsWithHistory = savedAccounts.filter(a => a.paymentHistory);
      expect(accountsWithHistory.length).toBeGreaterThan(0);

      accountsWithHistory.forEach(account => {
        const history = JSON.parse(account.paymentHistory);
        expect(Array.isArray(history)).toBe(true);
        expect(history.length).toBeGreaterThan(0);
        
        history.forEach((payment: any) => {
          expect(payment).toHaveProperty('date');
          expect(payment).toHaveProperty('status');
        });
      });
    });

    it('should generate credit history up to 10 years', async () => {
      // REQ-009: Include up to 10 years of credit history per consumer
      const savedAccounts: any[] = [];
      mockAccountRepo.save.mockImplementation((accounts: any[]) => {
        savedAccounts.push(...accounts);
        return Promise.resolve(accounts);
      });

      await service.generateTestData(5);

      const oldestAccounts = savedAccounts.filter(a => {
        const age = Date.now() - new Date(a.openDate).getTime();
        const years = age / (1000 * 60 * 60 * 24 * 365);
        return years >= 5;
      });

      expect(oldestAccounts.length).toBeGreaterThan(0);
    });

    it('should correlate account quality with credit score', async () => {
      const savedConsumers: any[] = [];
      const savedAccounts: any[] = [];
      
      mockConsumerRepo.save.mockImplementation((consumer: any) => {
        savedConsumers.push(consumer);
        return Promise.resolve(consumer);
      });
      
      mockAccountRepo.save.mockImplementation((accounts: any[]) => {
        savedAccounts.push(...accounts);
        return Promise.resolve(accounts);
      });

      await service.generateTestData(10);

      // High credit score consumers should have better account status
      const highScoreConsumers = savedConsumers.filter(c => c.creditScore >= 750);
      highScoreConsumers.forEach(consumer => {
        const consumerAccounts = savedAccounts.filter(a => a.consumerSsn === consumer.ssn);
        const chargedOffAccounts = consumerAccounts.filter(a => 
          a.status === AccountStatus.CHARGED_OFF || 
          a.status === AccountStatus.COLLECTION
        );
        
        // High score consumers should have few/no charged off accounts
        expect(chargedOffAccounts.length / consumerAccounts.length).toBeLessThan(0.1);
      });
    });
  });

  describe('Public Records Generation', () => {
    it('should generate public records for low credit score consumers', async () => {
      // REQ-012: Public records must include: bankruptcies, tax liens, civil judgments, collections
      const savedConsumers: any[] = [];
      const savedRecords: any[] = [];
      
      mockConsumerRepo.save.mockImplementation((consumer: any) => {
        savedConsumers.push(consumer);
        return Promise.resolve(consumer);
      });
      
      mockPublicRecordRepo.save.mockImplementation((records: any[]) => {
        savedRecords.push(...records);
        return Promise.resolve(records);
      });

      await service.generateTestData(20);

      // Low credit score consumers should have public records
      const lowScoreConsumers = savedConsumers.filter(c => c.creditScore < 580);
      const recordsForLowScore = savedRecords.filter(r => 
        lowScoreConsumers.some(c => c.ssn === r.consumerSsn)
      );

      expect(recordsForLowScore.length).toBeGreaterThan(0);

      // Check variety of record types
      const recordTypes = new Set(savedRecords.map(r => r.type));
      expect(recordTypes.size).toBeGreaterThan(1);
    });

    it('should not generate public records for excellent credit consumers', async () => {
      const savedConsumers: any[] = [];
      const savedRecords: any[] = [];
      
      mockConsumerRepo.save.mockImplementation((consumer: any) => {
        savedConsumers.push(consumer);
        return Promise.resolve(consumer);
      });
      
      mockPublicRecordRepo.save.mockImplementation((records: any[]) => {
        savedRecords.push(...records);
        return Promise.resolve(records);
      });

      await service.generateTestData(20);

      const excellentConsumers = savedConsumers.filter(c => c.creditScore >= 800);
      const recordsForExcellent = savedRecords.filter(r => 
        excellentConsumers.some(c => c.ssn === r.consumerSsn)
      );

      // Excellent credit consumers should have no public records
      expect(recordsForExcellent.length).toBe(0);
    });
  });

  describe('Inquiry Generation', () => {
    it('should generate realistic inquiry patterns', async () => {
      const savedInquiries: any[] = [];
      
      mockInquiryRepo.save.mockImplementation((inquiries: any[]) => {
        savedInquiries.push(...inquiries);
        return Promise.resolve(inquiries);
      });

      await service.generateTestData(10);

      expect(savedInquiries.length).toBeGreaterThan(0);
      
      // Should have both hard and soft inquiries
      const hardInquiries = savedInquiries.filter(i => i.type === InquiryType.HARD);
      const softInquiries = savedInquiries.filter(i => i.type === InquiryType.SOFT);
      
      expect(hardInquiries.length).toBeGreaterThan(0);
      expect(softInquiries.length).toBeGreaterThan(0);
    });

    it('should generate recent inquiries', async () => {
      const savedInquiries: any[] = [];
      
      mockInquiryRepo.save.mockImplementation((inquiries: any[]) => {
        savedInquiries.push(...inquiries);
        return Promise.resolve(inquiries);
      });

      await service.generateTestData(5);

      // All inquiries should be within last 2 years
      savedInquiries.forEach(inquiry => {
        const age = Date.now() - new Date(inquiry.date).getTime();
        const years = age / (1000 * 60 * 60 * 24 * 365);
        expect(years).toBeLessThanOrEqual(2);
      });
    });
  });

  describe('Employment Generation', () => {
    it('should generate employment history for consumers', async () => {
      // REQ-010: Include employment history (last 3 employers) and current income data
      const savedEmployment: any[] = [];
      
      mockEmploymentRepo.save.mockImplementation((employment: any[]) => {
        savedEmployment.push(...employment);
        return Promise.resolve(employment);
      });

      await service.generateTestData(10);

      expect(savedEmployment.length).toBeGreaterThan(0);
      
      // Check employment records have required fields
      savedEmployment.forEach(emp => {
        expect(emp.employer).toBeDefined();
        expect(emp.position).toBeDefined();
        expect(emp.startDate).toBeDefined();
      });
    });

    it('should generate up to 3 employers per consumer', async () => {
      // REQ-010: Last 3 employers
      const savedConsumers: any[] = [];
      const savedEmployment: any[] = [];
      
      mockConsumerRepo.save.mockImplementation((consumer: any) => {
        savedConsumers.push(consumer);
        return Promise.resolve(consumer);
      });
      
      mockEmploymentRepo.save.mockImplementation((employment: any[]) => {
        savedEmployment.push(...employment);
        return Promise.resolve(employment);
      });

      await service.generateTestData(5);

      // Count employment records per consumer
      savedConsumers.forEach(consumer => {
        const consumerEmployment = savedEmployment.filter(e => e.consumerSsn === consumer.ssn);
        expect(consumerEmployment.length).toBeGreaterThanOrEqual(1);
        expect(consumerEmployment.length).toBeLessThanOrEqual(3);
      });
    });

    it('should include current employment with income', async () => {
      // REQ-010: Current income data
      const savedEmployment: any[] = [];
      
      mockEmploymentRepo.save.mockImplementation((employment: any[]) => {
        savedEmployment.push(...employment);
        return Promise.resolve(employment);
      });

      await service.generateTestData(10);

      // Each consumer should have at least one current employment (no end date)
      const currentEmployments = savedEmployment.filter(e => !e.endDate);
      expect(currentEmployments.length).toBeGreaterThan(0);
      
      // Current employment should have income
      currentEmployments.forEach(emp => {
        expect(emp.annualIncome).toBeDefined();
        expect(emp.annualIncome).toBeGreaterThan(0);
      });
    });
  });

  describe('Data Consistency', () => {
    it('should complete generation without errors', async () => {
      await expect(service.generateTestData(10)).resolves.not.toThrow();
    });

    it('should handle large data generation', async () => {
      // Should handle the full 500 consumer generation
      await expect(service.generateTestData(500)).resolves.not.toThrow();
      
      expect(mockConsumerRepo.save).toHaveBeenCalledTimes(500);
    });

    it('should generate consistent data relationships', async () => {
      const savedConsumers: any[] = [];
      const savedAccounts: any[] = [];
      
      mockConsumerRepo.save.mockImplementation((consumer: any) => {
        savedConsumers.push(consumer);
        return Promise.resolve(consumer);
      });
      
      mockAccountRepo.save.mockImplementation((accounts: any[]) => {
        savedAccounts.push(...accounts);
        return Promise.resolve(accounts);
      });

      await service.generateTestData(5);

      // Every account should belong to a valid consumer
      savedAccounts.forEach(account => {
        const ownerExists = savedConsumers.some(c => c.ssn === account.consumerSsn);
        expect(ownerExists).toBe(true);
      });
    });
  });
});