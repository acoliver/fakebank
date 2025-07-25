import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { CreditReportController } from '@controllers/CreditReportController';
import { InquiryType, AccountType, AccountStatus } from '@types';

interface AuthRequest extends Request {
  user?: {
    id: string;
    username: string;
    role: string;
  };
}

describe('CreditReportController', () => {
  let controller: CreditReportController;
  let mockCreditReportService: any;
  let mockReq: Partial<AuthRequest>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;

  const mockSoftReport = {
    consumer: {
      ssn: '123-45-6789',
      firstName: 'John',
      lastName: 'Doe',
      dateOfBirth: new Date('1980-01-01'),
      currentAddress: {
        street: '123 Main St',
        city: 'Anytown',
        state: 'CA',
        zipCode: '12345'
      }
    },
    creditScore: 700,
    currentAccounts: [
      {
        accountNumber: 'CC1234',
        type: AccountType.CREDIT_CARD,
        creditor: 'Test Bank',
        status: AccountStatus.OPEN,
        balance: 2500,
        creditLimit: 10000,
        monthlyPayment: 125,
        openDate: new Date('2020-01-01')
      }
    ],
    publicRecords: []
  };

  const mockHardReport = {
    ...mockSoftReport,
    closedAccounts: [
      {
        accountNumber: 'AUTO123',
        type: AccountType.AUTO_LOAN,
        creditor: 'Auto Finance',
        status: AccountStatus.CLOSED,
        balance: 0,
        creditLimit: 25000,
        openDate: new Date('2018-01-01'),
        closeDate: new Date('2023-01-01'),
        paymentHistory: [
          { date: new Date('2023-01-01'), status: 'CURRENT' },
          { date: new Date('2022-12-01'), status: 'CURRENT' }
        ]
      }
    ],
    inquiries: [
      {
        creditor: 'Bank A',
        type: InquiryType.HARD,
        date: new Date('2023-01-01'),
        purpose: 'credit application'
      }
    ],
    employment: [
      {
        employer: 'Test Corp',
        position: 'Manager',
        startDate: new Date('2020-01-01'),
        annualIncome: 75000
      }
    ]
  };

  beforeEach(() => {
    mockCreditReportService = {
      getSoftCreditReport: vi.fn(),
      getHardCreditReport: vi.fn(),
      recordInquiry: vi.fn()
    };

    controller = new CreditReportController(mockCreditReportService);

    mockReq = {
      body: {},
      headers: {
        authorization: 'Bearer valid-token'
      },
      user: {
        id: 'user123',
        username: 'testuser',
        role: 'CUSTOMER_SERVICE'
      }
    };

    mockRes = {
      json: vi.fn(),
      status: vi.fn().mockReturnThis()
    };

    mockNext = vi.fn();
  });

  describe('POST /api/v1/credit-report/soft', () => {
    it('should return soft credit report for valid SSN', async () => {
      // REQ-004: Support soft credit pulls returning current accounts, balances, limits, status, score, and public records
      // REQ-017: POST /api/v1/credit-report/soft - Soft pull requiring SSN
      mockReq.body = { ssn: '123-45-6789' };
      
      mockCreditReportService.getSoftCreditReport.mockResolvedValue(mockSoftReport);

      await controller.softPull(mockReq as Request, mockRes as Response, mockNext);

      expect(mockCreditReportService.getSoftCreditReport).toHaveBeenCalledWith('123-45-6789');
      expect(mockRes.json).toHaveBeenCalledWith(mockSoftReport);
    });

    it('should include only current accounts in soft pull', async () => {
      // REQ-004: Soft pull excludes closed accounts
      mockReq.body = { ssn: '123-45-6789' };
      
      mockCreditReportService.getSoftCreditReport.mockResolvedValue(mockSoftReport);

      await controller.softPull(mockReq as Request, mockRes as Response, mockNext);

      const response = (mockRes.json as any).mock.calls[0][0];
      expect(response.currentAccounts).toBeDefined();
      expect(response.closedAccounts).toBeUndefined();
    });

    it('should exclude payment history in soft pull', async () => {
      // REQ-004: Soft pull excludes payment history
      mockReq.body = { ssn: '123-45-6789' };
      
      mockCreditReportService.getSoftCreditReport.mockResolvedValue(mockSoftReport);

      await controller.softPull(mockReq as Request, mockRes as Response, mockNext);

      const response = (mockRes.json as any).mock.calls[0][0];
      response.currentAccounts.forEach((account: any) => {
        expect(account.paymentHistory).toBeUndefined();
      });
    });

    it('should exclude employment data in soft pull', async () => {
      // REQ-004: Soft pull excludes employment data
      mockReq.body = { ssn: '123-45-6789' };
      
      mockCreditReportService.getSoftCreditReport.mockResolvedValue(mockSoftReport);

      await controller.softPull(mockReq as Request, mockRes as Response, mockNext);

      const response = (mockRes.json as any).mock.calls[0][0];
      expect(response.employment).toBeUndefined();
    });

    it('should not record inquiry for soft pull', async () => {
      // REQ-004: No inquiry recorded for soft pull
      mockReq.body = { ssn: '123-45-6789' };
      
      mockCreditReportService.getSoftCreditReport.mockResolvedValue(mockSoftReport);

      await controller.softPull(mockReq as Request, mockRes as Response, mockNext);

      expect(mockCreditReportService.recordInquiry).not.toHaveBeenCalled();
    });

    it('should validate SSN is provided', async () => {
      mockReq.body = {};

      await controller.softPull(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'SSN is required'
        })
      );
      expect(mockCreditReportService.getSoftCreditReport).not.toHaveBeenCalled();
    });

    it('should handle invalid SSN (404)', async () => {
      mockReq.body = { ssn: '999-99-9999' };
      
      const error = new Error('Consumer not found');
      (error as any).status = 404;
      mockCreditReportService.getSoftCreditReport.mockRejectedValue(error);

      await controller.softPull(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(error);
    });
  });

  describe('POST /api/v1/credit-report/hard', () => {
    it('should return full credit report for hard pull', async () => {
      // REQ-005: Support hard credit pulls returning full credit history
      // REQ-018: POST /api/v1/credit-report/hard - Hard pull requiring SSN
      mockReq.body = { ssn: '123-45-6789' };
      
      mockCreditReportService.getHardCreditReport.mockResolvedValue(mockHardReport);

      await controller.hardPull(mockReq as Request, mockRes as Response, mockNext);

      expect(mockCreditReportService.getHardCreditReport).toHaveBeenCalledWith('123-45-6789');
      expect(mockRes.json).toHaveBeenCalledWith(mockHardReport);
    });

    it('should include closed accounts in hard pull', async () => {
      // REQ-005: Hard pull includes closed accounts
      mockReq.body = { ssn: '123-45-6789' };
      
      mockCreditReportService.getHardCreditReport.mockResolvedValue(mockHardReport);

      await controller.hardPull(mockReq as Request, mockRes as Response, mockNext);

      const response = (mockRes.json as any).mock.calls[0][0];
      expect(response.closedAccounts).toBeDefined();
      expect(response.closedAccounts).toHaveLength(1);
    });

    it('should include payment history in hard pull', async () => {
      // REQ-005: Hard pull includes payment history
      mockReq.body = { ssn: '123-45-6789' };
      
      mockCreditReportService.getHardCreditReport.mockResolvedValue(mockHardReport);

      await controller.hardPull(mockReq as Request, mockRes as Response, mockNext);

      const response = (mockRes.json as any).mock.calls[0][0];
      expect(response.closedAccounts[0].paymentHistory).toBeDefined();
      expect(response.closedAccounts[0].paymentHistory).toHaveLength(2);
    });

    it('should include employment data in hard pull', async () => {
      // REQ-005: Hard pull includes employment data
      mockReq.body = { ssn: '123-45-6789' };
      
      mockCreditReportService.getHardCreditReport.mockResolvedValue(mockHardReport);

      await controller.hardPull(mockReq as Request, mockRes as Response, mockNext);

      const response = (mockRes.json as any).mock.calls[0][0];
      expect(response.employment).toBeDefined();
      expect(response.employment).toHaveLength(1);
    });

    it('should record inquiry before hard pull', async () => {
      // REQ-006: Hard pulls must record an inquiry entry with "FakeBank, hard pull, [date]"
      mockReq.body = { ssn: '123-45-6789' };
      
      mockCreditReportService.getHardCreditReport.mockResolvedValue(mockHardReport);

      await controller.hardPull(mockReq as Request, mockRes as Response, mockNext);

      expect(mockCreditReportService.recordInquiry).toHaveBeenCalledWith(
        '123-45-6789',
        'FakeBank',
        InquiryType.HARD,
        'hard pull'
      );
      
      // Verify inquiry is recorded before pulling report
      const callOrder = mockCreditReportService.recordInquiry.mock.invocationCallOrder[0];
      const reportCallOrder = mockCreditReportService.getHardCreditReport.mock.invocationCallOrder[0];
      expect(callOrder).toBeLessThan(reportCallOrder);
    });

    it('should handle multiple hard pulls creating multiple inquiries', async () => {
      // REQ-006: Multiple hard pulls create multiple inquiries
      mockReq.body = { ssn: '123-45-6789' };
      
      mockCreditReportService.getHardCreditReport.mockResolvedValue(mockHardReport);

      // First hard pull
      await controller.hardPull(mockReq as Request, mockRes as Response, mockNext);
      
      // Second hard pull
      await controller.hardPull(mockReq as Request, mockRes as Response, mockNext);

      expect(mockCreditReportService.recordInquiry).toHaveBeenCalledTimes(2);
    });

    it('should validate SSN is provided', async () => {
      mockReq.body = {};

      await controller.hardPull(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'SSN is required'
        })
      );
      expect(mockCreditReportService.recordInquiry).not.toHaveBeenCalled();
      expect(mockCreditReportService.getHardCreditReport).not.toHaveBeenCalled();
    });

    it('should handle invalid SSN (404)', async () => {
      mockReq.body = { ssn: '999-99-9999' };
      
      const error = new Error('Consumer not found');
      (error as any).status = 404;
      mockCreditReportService.getHardCreditReport.mockRejectedValue(error);

      await controller.hardPull(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(error);
    });

    it('should continue with report even if inquiry recording fails', async () => {
      mockReq.body = { ssn: '123-45-6789' };
      
      // Inquiry recording fails but report should still be pulled
      mockCreditReportService.recordInquiry.mockRejectedValue(new Error('DB error'));
      mockCreditReportService.getHardCreditReport.mockResolvedValue(mockHardReport);

      await controller.hardPull(mockReq as Request, mockRes as Response, mockNext);

      // Should still get the report
      expect(mockCreditReportService.getHardCreditReport).toHaveBeenCalled();
      expect(mockRes.json).toHaveBeenCalledWith(mockHardReport);
    });
  });

  describe('SSN Validation', () => {
    it('should accept valid SSN formats', async () => {
      const validSSNs = [
        '123-45-6789',
        '987-65-4321',
        '111-22-3333'
      ];

      for (const ssn of validSSNs) {
        mockReq.body = { ssn };
        mockCreditReportService.getSoftCreditReport.mockResolvedValue(mockSoftReport);

        await controller.softPull(mockReq as Request, mockRes as Response, mockNext);

        expect(mockCreditReportService.getSoftCreditReport).toHaveBeenCalledWith(ssn);
      }
    });

    it('should handle empty SSN', async () => {
      mockReq.body = { ssn: '' };

      await controller.softPull(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'SSN is required'
        })
      );
    });

    it('should handle null SSN', async () => {
      mockReq.body = { ssn: null };

      await controller.softPull(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'SSN is required'
        })
      );
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors in soft pull', async () => {
      mockReq.body = { ssn: '123-45-6789' };
      
      const error = new Error('Database connection failed');
      mockCreditReportService.getSoftCreditReport.mockRejectedValue(error);

      await controller.softPull(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(error);
      expect(mockRes.json).not.toHaveBeenCalled();
    });

    it('should handle service errors in hard pull', async () => {
      mockReq.body = { ssn: '123-45-6789' };
      
      const error = new Error('Database connection failed');
      mockCreditReportService.getHardCreditReport.mockRejectedValue(error);

      await controller.hardPull(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(error);
      expect(mockRes.json).not.toHaveBeenCalled();
    });
  });
});