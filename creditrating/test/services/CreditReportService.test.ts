import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Repository } from 'typeorm';
import { CreditReportService } from '@services/CreditReportService';
import { Consumer } from '@models/Consumer';
import { Account } from '@models/Account';
import { PublicRecord } from '@models/PublicRecord';
import { Inquiry } from '@models/Inquiry';
import { Employment } from '@models/Employment';
import { AccountType, AccountStatus, PublicRecordType, PublicRecordStatus, InquiryType } from '@types';

describe('CreditReportService', () => {
  let service: CreditReportService;
  let mockConsumerRepo: any;
  let mockAccountRepo: any;
  let mockPublicRecordRepo: any;
  let mockInquiryRepo: any;
  let mockEmploymentRepo: any;

  const testConsumer = {
    ssn: '123-45-6789',
    firstName: 'John',
    lastName: 'Doe',
    dateOfBirth: new Date('1980-01-01'),
    currentAddressStreet: '123 Main St',
    currentAddressCity: 'Anytown',
    currentAddressState: 'CA',
    currentAddressZipCode: '12345',
    creditScore: 700
  };

  const testAccounts = [
    {
      id: 1,
      accountNumber: 'CC1234',
      type: AccountType.CREDIT_CARD,
      creditor: 'Test Bank',
      status: AccountStatus.OPEN,
      balance: 2500,
      creditLimit: 10000,
      monthlyPayment: 125,
      openDate: new Date('2020-01-01'),
      paymentHistory: JSON.stringify([
        { date: '2023-12-01', status: 'CURRENT' },
        { date: '2023-11-01', status: 'CURRENT' }
      ])
    },
    {
      id: 2,
      accountNumber: 'AUTO123',
      type: AccountType.AUTO_LOAN,
      creditor: 'Auto Finance',
      status: AccountStatus.CLOSED,
      balance: 0,
      creditLimit: 25000,
      monthlyPayment: 450,
      openDate: new Date('2018-01-01'),
      closeDate: new Date('2023-01-01')
    }
  ];

  const testPublicRecords = [
    {
      id: 1,
      type: PublicRecordType.TAX_LIEN,
      filingDate: new Date('2021-01-01'),
      amount: 5000,
      status: PublicRecordStatus.SATISFIED,
      resolvedDate: new Date('2022-01-01')
    }
  ];

  const testInquiries = [
    {
      id: 1,
      creditor: 'Bank A',
      type: InquiryType.HARD,
      date: new Date('2023-01-01'),
      purpose: 'credit application'
    },
    {
      id: 2,
      creditor: 'Bank B',
      type: InquiryType.SOFT,
      date: new Date('2023-06-01'),
      purpose: 'account review'
    }
  ];

  const testEmployment = [
    {
      id: 1,
      employer: 'Current Corp',
      position: 'Manager',
      startDate: new Date('2020-01-01'),
      annualIncome: 75000
    },
    {
      id: 2,
      employer: 'Previous Inc',
      position: 'Analyst',
      startDate: new Date('2017-01-01'),
      endDate: new Date('2019-12-31'),
      annualIncome: 60000
    }
  ];

  beforeEach(() => {
    mockConsumerRepo = {
      findOne: vi.fn()
    };
    mockAccountRepo = {
      find: vi.fn()
    };
    mockPublicRecordRepo = {
      find: vi.fn()
    };
    mockInquiryRepo = {
      find: vi.fn(),
      save: vi.fn()
    };
    mockEmploymentRepo = {
      find: vi.fn()
    };

    service = new CreditReportService(
      mockConsumerRepo,
      mockAccountRepo,
      mockPublicRecordRepo,
      mockInquiryRepo,
      mockEmploymentRepo
    );
  });

  describe('getSoftCreditReport', () => {
    it('should return current accounts and basic info for soft pull', async () => {
      // REQ-004: Support soft credit pulls returning current accounts, balances, limits, status, score, and public records
      mockConsumerRepo.findOne.mockResolvedValue(testConsumer);
      mockAccountRepo.find.mockResolvedValue([testAccounts[0]]); // Only open account
      mockPublicRecordRepo.find.mockResolvedValue(testPublicRecords);

      const report = await service.getSoftCreditReport('123-45-6789');

      expect(report.consumer).toEqual({
        ssn: testConsumer.ssn,
        firstName: testConsumer.firstName,
        lastName: testConsumer.lastName,
        dateOfBirth: testConsumer.dateOfBirth,
        currentAddress: {
          street: testConsumer.currentAddressStreet,
          city: testConsumer.currentAddressCity,
          state: testConsumer.currentAddressState,
          zipCode: testConsumer.currentAddressZipCode
        }
      });
      expect(report.creditScore).toBe(700);
      expect(report.currentAccounts).toHaveLength(1);
      expect(report.currentAccounts[0].status).toBe(AccountStatus.OPEN);
      expect(report.publicRecords).toHaveLength(1);
      expect(report.closedAccounts).toBeUndefined();
      expect(report.inquiries).toBeUndefined();
      expect(report.employment).toBeUndefined();
    });

    it('should exclude payment history in soft pull', async () => {
      // REQ-004: Soft pull should not include detailed payment history
      mockConsumerRepo.findOne.mockResolvedValue(testConsumer);
      mockAccountRepo.find.mockResolvedValue([testAccounts[0]]);
      mockPublicRecordRepo.find.mockResolvedValue([]);

      const report = await service.getSoftCreditReport('123-45-6789');

      expect(report.currentAccounts[0].paymentHistory).toBeUndefined();
    });

    it('should not record inquiry for soft pull', async () => {
      // REQ-004: Soft pulls should not record inquiries
      mockConsumerRepo.findOne.mockResolvedValue(testConsumer);
      mockAccountRepo.find.mockResolvedValue([]);
      mockPublicRecordRepo.find.mockResolvedValue([]);

      await service.getSoftCreditReport('123-45-6789');

      expect(mockInquiryRepo.save).not.toHaveBeenCalled();
    });

    it('should return 404 for invalid SSN', async () => {
      mockConsumerRepo.findOne.mockResolvedValue(null);

      await expect(service.getSoftCreditReport('999-99-9999'))
        .rejects.toThrow('Consumer not found');
    });
  });

  describe('getHardCreditReport', () => {
    it('should return full credit history for hard pull', async () => {
      // REQ-005: Support hard credit pulls returning full credit history including closed accounts, payment history, collections, and inquiries
      mockConsumerRepo.findOne.mockResolvedValue(testConsumer);
      mockAccountRepo.find
        .mockResolvedValueOnce([testAccounts[0]]) // Current accounts
        .mockResolvedValueOnce([testAccounts[1]]); // Closed accounts
      mockPublicRecordRepo.find.mockResolvedValue(testPublicRecords);
      mockInquiryRepo.find.mockResolvedValue(testInquiries);
      mockEmploymentRepo.find.mockResolvedValue(testEmployment);

      const report = await service.getHardCreditReport('123-45-6789');

      expect(report.currentAccounts).toHaveLength(1);
      expect(report.closedAccounts).toHaveLength(1);
      expect(report.closedAccounts![0].status).toBe(AccountStatus.CLOSED);
      expect(report.publicRecords).toHaveLength(1);
      expect(report.inquiries).toHaveLength(2);
      expect(report.employment).toHaveLength(2);
    });

    it('should include payment history in hard pull', async () => {
      // REQ-005: Hard pull includes payment history
      mockConsumerRepo.findOne.mockResolvedValue(testConsumer);
      mockAccountRepo.find.mockResolvedValue([testAccounts[0]]);
      mockPublicRecordRepo.find.mockResolvedValue([]);
      mockInquiryRepo.find.mockResolvedValue([]);
      mockEmploymentRepo.find.mockResolvedValue([]);

      const report = await service.getHardCreditReport('123-45-6789');

      expect(report.currentAccounts[0].paymentHistory).toBeDefined();
      const history = report.currentAccounts[0].paymentHistory;
      expect(history).toHaveLength(2);
      expect(history![0].status).toBe('CURRENT');
    });

    it('should include employment history in hard pull', async () => {
      // REQ-010: Include employment history data
      mockConsumerRepo.findOne.mockResolvedValue(testConsumer);
      mockAccountRepo.find.mockResolvedValue([]);
      mockPublicRecordRepo.find.mockResolvedValue([]);
      mockInquiryRepo.find.mockResolvedValue([]);
      mockEmploymentRepo.find.mockResolvedValue(testEmployment);

      const report = await service.getHardCreditReport('123-45-6789');

      expect(report.employment).toHaveLength(2);
      expect(report.employment![0].employer).toBe('Current Corp');
      expect(report.employment![0].annualIncome).toBe(75000);
    });

    it('should return 404 for invalid SSN', async () => {
      mockConsumerRepo.findOne.mockResolvedValue(null);

      await expect(service.getHardCreditReport('999-99-9999'))
        .rejects.toThrow('Consumer not found');
    });
  });

  describe('recordInquiry', () => {
    it('should record hard pull inquiry with FakeBank', async () => {
      // REQ-006: Hard pulls must record an inquiry entry with "FakeBank, hard pull, [date]"
      const ssn = '123-45-6789';
      const savedInquiry = {
        id: 3,
        creditor: 'FakeBank',
        type: InquiryType.HARD,
        date: new Date(),
        purpose: 'hard pull',
        consumerSsn: ssn
      };

      mockInquiryRepo.save.mockResolvedValue(savedInquiry);

      await service.recordInquiry(ssn, 'FakeBank', InquiryType.HARD, 'hard pull');

      expect(mockInquiryRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          creditor: 'FakeBank',
          type: InquiryType.HARD,
          purpose: 'hard pull',
          consumerSsn: ssn
        })
      );
    });

    it('should record inquiry with current date', async () => {
      const ssn = '123-45-6789';
      const beforeCall = new Date();

      await service.recordInquiry(ssn, 'Test Bank', InquiryType.HARD, 'application');

      const afterCall = new Date();
      const savedCall = mockInquiryRepo.save.mock.calls[0][0];
      
      expect(savedCall.date.getTime()).toBeGreaterThanOrEqual(beforeCall.getTime());
      expect(savedCall.date.getTime()).toBeLessThanOrEqual(afterCall.getTime());
    });

    it('should support soft inquiries', async () => {
      await service.recordInquiry('123-45-6789', 'Credit Monitor', InquiryType.SOFT, 'monitoring');

      expect(mockInquiryRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          type: InquiryType.SOFT
        })
      );
    });
  });

  describe('Data Consistency', () => {
    it('should return consistent credit score for same SSN', async () => {
      // REQ-007: SSN serves as primary key - same SSN always returns same credit score and history
      mockConsumerRepo.findOne.mockResolvedValue(testConsumer);
      mockAccountRepo.find.mockResolvedValue([]);
      mockPublicRecordRepo.find.mockResolvedValue([]);

      const report1 = await service.getSoftCreditReport('123-45-6789');
      const report2 = await service.getSoftCreditReport('123-45-6789');

      expect(report1.creditScore).toBe(report2.creditScore);
      expect(report1.consumer.ssn).toBe(report2.consumer.ssn);
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      mockConsumerRepo.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.getSoftCreditReport('123-45-6789'))
        .rejects.toThrow('Database error');
    });

    it('should validate SSN format', async () => {
      await expect(service.getSoftCreditReport('invalid-ssn'))
        .rejects.toThrow('Invalid SSN format');
    });
  });
});