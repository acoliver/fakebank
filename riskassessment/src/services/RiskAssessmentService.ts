import { RiskAssessmentRepository } from '../repositories/RiskAssessmentRepository.js';
import { RiskCalculationService } from './RiskCalculationService.js';
import { CustomerClient } from '@fakebank/customer-client';
import { AccountsClient } from '@fakebank/accounts-client';
import { CreditRatingClient } from '@fakebank/credit-rating-client';
import { RiskAssessment } from '../models/RiskAssessment.js';
import { Cache } from '../utils/cache.js';
import { NotFoundError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';
import type { ProductType, CreditReport } from '../domain-types/index.js';

export class RiskAssessmentService {
  private repository: RiskAssessmentRepository;
  private calculationService: RiskCalculationService;
  private consumerClient: CustomerClient;
  private accountClient: AccountsClient;
  private creditRatingClient: CreditRatingClient;
  private creditReportCache: Cache<CreditReport | null>;

  constructor(
    consumerClient: CustomerClient,
    accountClient: AccountsClient,
    creditRatingClient: CreditRatingClient,
    calculationService: RiskCalculationService
  ) {
    this.repository = new RiskAssessmentRepository();
    this.calculationService = calculationService;
    this.consumerClient = consumerClient;
    this.accountClient = accountClient;
    this.creditRatingClient = creditRatingClient;
    this.creditReportCache = new Cache<CreditReport | null>(5); // 5 minute TTL
  }

  public async createAssessment(
    consumerId: string,
    productType: ProductType
  ): Promise<RiskAssessment> {
    logger.info('Creating risk assessment', { consumerId, productType });

    // Validate consumer exists
    const customerResponse = await this.consumerClient.getCustomer(consumerId);
    
    // Map to our domain type
    const consumer = {
      id: customerResponse.id,
      firstName: customerResponse.firstName,
      lastName: customerResponse.lastName,
      email: customerResponse.email,
      phoneNumber: customerResponse.phoneNumber,
      ssn: customerResponse.ssn,
      dateOfBirth: customerResponse.dateOfBirth,
      address: customerResponse.address,
      createdAt: new Date(customerResponse.createdAt),
      updatedAt: new Date(customerResponse.updatedAt)
    };
    
    // Get credit report (with caching)
    const cacheKey = `credit_${consumer.ssn}`;
    let creditReport = this.creditReportCache.get(cacheKey);
    
    if (!creditReport) {
      const report = await this.creditRatingClient.pullSoftReport(consumer.ssn);
      if (!report) {
        throw new Error('Unable to retrieve credit report');
      }
      creditReport = report;
      this.creditReportCache.set(cacheKey, creditReport);
    }
    
    // Get bank accounts
    const accountsResponse = await this.accountClient.getAccountsByConsumer(consumerId);
    
    // Map to our domain type
    const accounts = accountsResponse.map((acc: any) => ({
      id: acc.id,
      consumerId: acc.consumerId,
      accountNumber: acc.accountNumber,
      accountType: acc.accountType,
      balance: acc.balance || 0,
      status: acc.status,
      openedDate: new Date(acc.openedDate),
      lastTransactionDate: acc.lastTransactionDate ? new Date(acc.lastTransactionDate) : new Date(),
      overdraftCount: acc.overdraftCount || 0,
      missedPayments: acc.missedPayments || 0
    }));
    
    // Calculate risk
    const assessment = await this.calculationService.calculateRisk(
      consumer,
      creditReport!,
      accounts,
      productType
    );
    
    // Save assessment
    const savedAssessment = await this.repository.create(assessment);
    
    logger.info('Risk assessment created', { 
      assessmentId: savedAssessment.id,
      riskLevel: savedAssessment.riskLevel 
    });
    
    return savedAssessment;
  }

  public async getAssessment(assessmentId: string): Promise<RiskAssessment> {
    logger.info('Getting risk assessment', { assessmentId });
    
    const assessment = await this.repository.findById(assessmentId);
    
    if (!assessment) {
      throw new NotFoundError('Risk assessment not found');
    }
    
    return assessment;
  }

  public async getConsumerAssessments(consumerId: string): Promise<RiskAssessment[]> {
    logger.info('Getting consumer assessments', { consumerId });
    
    return this.repository.findByConsumerId(consumerId);
  }

  public async getLatestAssessment(
    consumerId: string,
    productType: ProductType
  ): Promise<RiskAssessment | null> {
    logger.info('Getting latest assessment', { consumerId, productType });
    
    return this.repository.findLatestByConsumerAndProduct(consumerId, productType);
  }

  public async deleteExpiredAssessments(): Promise<number> {
    logger.info('Deleting expired assessments');
    
    const deletedCount = await this.repository.deleteExpired();
    
    logger.info('Expired assessments deleted', { count: deletedCount });
    
    return deletedCount;
  }

  public async getAssessmentHistory(
    consumerId: string,
    page: number,
    limit: number
  ): Promise<{ assessments: RiskAssessment[]; total: number }> {
    logger.info('Getting assessment history', { consumerId, page, limit });
    
    return this.repository.findByConsumerIdPaginated(consumerId, page, limit);
  }
}