import { Request, Response, NextFunction } from 'express';
import { CreditReportService } from '@services/CreditReportService';
import { CreditReportRequest, InquiryType } from '@types';
import { ValidationError } from '@utils/errors';

export class CreditReportController {
  private creditReportService: CreditReportService;

  constructor(creditReportService: CreditReportService) {
    this.creditReportService = creditReportService;
  }

  public async softPull(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { ssn } = req.body as CreditReportRequest;

      if (!ssn) {
        throw new ValidationError('SSN is required');
      }

      const report = await this.creditReportService.getSoftCreditReport(ssn);
      
      res.json(report);
    } catch (error) {
      next(error);
    }
  }

  public async hardPull(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { ssn } = req.body as CreditReportRequest;

      if (!ssn) {
        throw new ValidationError('SSN is required');
      }

      await this.creditReportService.recordInquiry(
        ssn,
        'FakeBank',
        InquiryType.HARD,
        'hard pull'
      );

      const report = await this.creditReportService.getHardCreditReport(ssn);
      
      res.json(report);
    } catch (error) {
      next(error);
    }
  }
}