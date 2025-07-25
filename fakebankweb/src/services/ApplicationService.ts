import { BaseError, NotFoundError, ValidationError } from '@utils/errors';
import { logger } from '@utils/logger';
import { env } from '@lib/env';
import { 
  RiskAssessmentClient,
  CreditRatingClient,
  ConsumerClient
} from '@lib/clients';
import type { 
  CreditApplication,
  RiskAssessment,
  ProductType,
  ApplicationStatus,
  PaginatedResponse,
  PaginationParams,
  Consumer,
  CreditRating
} from '@/types';
import { v4 as uuidv4 } from 'uuid';

/**
 * Service for managing credit applications and risk assessments
 */
export class ApplicationService {
  private riskAssessmentClient: RiskAssessmentClient;
  private creditRatingClient: CreditRatingClient;
  private consumerClient: ConsumerClient;

  constructor() {
    this.riskAssessmentClient = new RiskAssessmentClient();
    this.creditRatingClient = new CreditRatingClient();
    this.consumerClient = new ConsumerClient();
  }

  /**
   * Create a new credit application
   */
  async createApplication(
    token: string,
    applicationData: {
      consumerId: string;
      productType: ProductType;
      requestedAmount: number;
      purpose: string;
      term?: number;
    }
  ): Promise<CreditApplication> {
    try {
      logger.info('Creating new application', { consumerId: applicationData.consumerId });
      
      // Check if mock data is enabled
      if (env.ENABLE_MOCK_DATA === 'true') {
        const mockApplication: CreditApplication = {
          id: `app-${uuidv4()}`,
          consumerId: applicationData.consumerId,
          productType: applicationData.productType,
          requestedAmount: applicationData.requestedAmount,
          approvedAmount: null,
          purpose: applicationData.purpose,
          term: applicationData.term || 36,
          status: 'PENDING',
          submittedAt: new Date(),
          updatedAt: new Date(),
          createdBy: 'system',
          creditRating: {
            score: 720,
            rating: 'GOOD',
            factors: ['Payment History', 'Credit Utilization'],
            updatedAt: new Date()
          },
          riskAssessment: null,
          documents: [],
          notes: []
        };
        
        logger.info('Created mock application', { applicationId: mockApplication.id });
        return mockApplication;
      }
      
      // Validate consumer exists
      await this.consumerClient.getConsumer(token, applicationData.consumerId);
      
      // Create application
      const application = await this.riskAssessmentClient.createApplication(token, {
        ...applicationData,
        term: applicationData.term || 60, // Default to 60 months if not specified
        status: 'DRAFT',
        createdAt: new Date(),
        updatedAt: new Date()
      });
      
      return application;
    } catch (error) {
      logger.error('Create application failed', { error });
      throw new BaseError('Failed to create application', 'CREATE_APPLICATION_FAILED', 500, error as Error);
    }
  }

  /**
   * Get application by ID with full details
   */
  async getApplicationWithDetails(
    token: string,
    applicationId: string
  ): Promise<{
    application: CreditApplication;
    consumer: Consumer;
    creditRating: CreditRating;
    assessment?: RiskAssessment;
  }> {
    try {
      logger.info('Getting application details', { applicationId });
      
      // Get application
      const application = await this.riskAssessmentClient.getApplication(token, applicationId);
      
      // Get related data in parallel
      const [consumer, creditRating, assessment] = await Promise.all([
        this.consumerClient.getConsumer(token, application.consumerId),
        this.creditRatingClient.getCurrentRating(token, application.consumerId),
        this.riskAssessmentClient.getAssessment(token, applicationId).catch(() => undefined)
      ]);
      
      return {
        application,
        consumer,
        creditRating,
        assessment
      };
    } catch (error) {
      logger.error('Get application details failed', { error, applicationId });
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new BaseError('Failed to get application details', 'GET_APPLICATION_DETAILS_FAILED', 500, error as Error);
    }
  }

  /**
   * Update application (while in DRAFT status)
   */
  async updateDraftApplication(
    token: string,
    applicationId: string,
    updates: Partial<CreditApplication>
  ): Promise<CreditApplication> {
    try {
      logger.info('Updating draft application', { applicationId });
      
      // Get current application to check status
      const current = await this.riskAssessmentClient.getApplication(token, applicationId);
      
      if (current.status !== 'DRAFT') {
        throw new ValidationError({
          status: ['Can only update applications in DRAFT status']
        });
      }
      
      // Update application
      const updated = await this.riskAssessmentClient.updateApplication(token, applicationId, {
        ...updates,
        updatedAt: new Date()
      });
      
      return updated;
    } catch (error) {
      logger.error('Update draft application failed', { error, applicationId });
      throw error instanceof ValidationError ? error : new BaseError('Failed to update application', 'UPDATE_APPLICATION_FAILED', 500, error as Error);
    }
  }

  /**
   * Submit application for risk assessment
   */
  async submitApplication(
    token: string,
    applicationId: string
  ): Promise<{
    application: CreditApplication;
    assessment: RiskAssessment;
  }> {
    try {
      logger.info('Submitting application for assessment', { applicationId });
      
      // Submit for assessment
      const assessment = await this.riskAssessmentClient.submitApplication(token, applicationId);
      
      // Update application status
      const application = await this.riskAssessmentClient.updateApplication(token, applicationId, {
        status: 'PENDING',
        submittedDate: new Date()
      });
      
      return {
        application,
        assessment
      };
    } catch (error) {
      logger.error('Submit application failed', { error, applicationId });
      throw new BaseError('Failed to submit application', 'SUBMIT_APPLICATION_FAILED', 500, error as Error);
    }
  }

  /**
   * Get pending applications requiring review
   */
  async getPendingApplications(
    token: string,
    pagination?: PaginationParams
  ): Promise<PaginatedResponse<CreditApplication>> {
    try {
      return await this.riskAssessmentClient.getApplicationsByStatus(token, 'PENDING', pagination);
    } catch (error) {
      logger.error('Get pending applications failed', { error });
      return {
        data: [],
        total: 0,
        page: pagination?.page || 1,
        limit: pagination?.pageSize || 20,
        totalPages: 0
      };
    }
  }

  /**
   * Get applications by status
   */
  async getApplicationsByStatus(
    token: string,
    status: ApplicationStatus,
    pagination?: PaginationParams
  ): Promise<PaginatedResponse<CreditApplication>> {
    try {
      return await this.riskAssessmentClient.getApplicationsByStatus(token, status, pagination);
    } catch (error) {
      logger.error('Get applications by status failed', { error, status });
      return {
        data: [],
        total: 0,
        page: pagination?.page || 1,
        limit: pagination?.pageSize || 20,
        totalPages: 0
      };
    }
  }

  /**
   * Calculate preliminary eligibility
   */
  async checkEligibility(
    token: string,
    data: {
      consumerId: string;
      productType: ProductType;
      requestedAmount: number;
      term?: number;
    }
  ): Promise<{
    eligible: boolean;
    estimatedRate?: number;
    maxAmount?: number;
    reasons?: string[];
    requiredDocuments: string[];
  }> {
    try {
      logger.info('Checking eligibility', { consumerId: data.consumerId });
      
      // Get consumer credit rating
      const creditRating = await this.creditRatingClient.getCurrentRating(token, data.consumerId);
      
      // Get preliminary risk assessment
      const preliminary = await this.riskAssessmentClient.calculatePreliminaryRisk(token, data);
      
      // Determine eligibility based on credit score and risk level
      const eligible = creditRating.score >= 600 && preliminary.estimatedRiskLevel !== 'HIGH';
      
      // Calculate estimated rate based on credit score
      let estimatedRate = 0;
      if (eligible) {
        if (creditRating.score >= 800) estimatedRate = 3.5;
        else if (creditRating.score >= 700) estimatedRate = 5.5;
        else if (creditRating.score >= 650) estimatedRate = 8.5;
        else estimatedRate = 12.5;
      }
      
      // Calculate max amount based on product type and credit score
      let maxAmount = 0;
      if (eligible) {
        switch (data.productType) {
          case 'PERSONAL_LOAN':
            maxAmount = creditRating.score >= 700 ? 50000 : 25000;
            break;
          case 'AUTO_LOAN':
            maxAmount = creditRating.score >= 700 ? 75000 : 35000;
            break;
          case 'MORTGAGE':
            maxAmount = creditRating.score >= 700 ? 500000 : 250000;
            break;
          case 'CREDIT_CARD':
            maxAmount = creditRating.score >= 700 ? 25000 : 10000;
            break;
        }
      }
      
      const reasons = [];
      if (!eligible) {
        if (creditRating.score < 600) reasons.push('Credit score below minimum requirement');
        if (preliminary.estimatedRiskLevel === 'HIGH') reasons.push('High risk profile');
      }
      
      return {
        eligible,
        estimatedRate,
        maxAmount,
        reasons,
        requiredDocuments: preliminary.requiredDocuments
      };
    } catch (error) {
      logger.error('Check eligibility failed', { error });
      return {
        eligible: false,
        reasons: ['Unable to determine eligibility'],
        requiredDocuments: []
      };
    }
  }

  /**
   * Approve application (SUPERVISOR only)
   */
  async approveApplication(
    token: string,
    applicationId: string,
    approvalData: {
      approvedAmount: number;
      interestRate: number;
      term: number;
      conditions?: string[];
    }
  ): Promise<CreditApplication> {
    try {
      logger.info('Approving application', { applicationId });
      
      // Update application with approval data
      const application = await this.riskAssessmentClient.updateApplication(token, applicationId, {
        status: 'APPROVED',
        term: approvalData.term,
        decidedDate: new Date(),
        metadata: {
          approvedAmount: approvalData.approvedAmount,
          interestRate: approvalData.interestRate,
          conditions: approvalData.conditions
        }
      });
      
      return application;
    } catch (error) {
      logger.error('Approve application failed', { error, applicationId });
      throw new BaseError('Failed to approve application', 'APPROVE_APPLICATION_FAILED', 500, error as Error);
    }
  }

  /**
   * Decline application (SUPERVISOR only)
   */
  async declineApplication(
    token: string,
    applicationId: string,
    reason: string
  ): Promise<CreditApplication> {
    try {
      logger.info('Declining application', { applicationId });
      
      const application = await this.riskAssessmentClient.updateApplication(token, applicationId, {
        status: 'DECLINED',
        decidedDate: new Date(),
        metadata: {
          declineReason: reason
        }
      });
      
      return application;
    } catch (error) {
      logger.error('Decline application failed', { error, applicationId });
      throw new BaseError('Failed to decline application', 'DECLINE_APPLICATION_FAILED', 500, error as Error);
    }
  }

  /**
   * Request manual review for application
   */
  async requestManualReview(
    token: string,
    applicationId: string,
    reason: string
  ): Promise<CreditApplication> {
    try {
      logger.info('Requesting manual review', { applicationId });
      
      const application = await this.riskAssessmentClient.updateApplication(token, applicationId, {
        status: 'REVIEW',
        metadata: {
          reviewReason: reason,
          reviewRequestedAt: new Date()
        }
      });
      
      return application;
    } catch (error) {
      logger.error('Request manual review failed', { error, applicationId });
      throw new BaseError('Failed to request manual review', 'REQUEST_REVIEW_FAILED', 500, error as Error);
    }
  }

  /**
   * Withdraw application
   */
  async withdrawApplication(
    token: string,
    applicationId: string,
    reason: string
  ): Promise<CreditApplication> {
    try {
      logger.info('Withdrawing application', { applicationId });
      return await this.riskAssessmentClient.withdrawApplication(token, applicationId, reason);
    } catch (error) {
      logger.error('Withdraw application failed', { error, applicationId });
      throw new BaseError('Failed to withdraw application', 'WITHDRAW_APPLICATION_FAILED', 500, error as Error);
    }
  }

  /**
   * Get application statistics
   */
  async getApplicationStats(
    token: string,
    timeframe?: { from: Date; to: Date }
  ): Promise<{
    total: number;
    byStatus: Record<ApplicationStatus, number>;
    byProduct: Record<ProductType, number>;
    approvalRate: number;
    averageAmount: number;
    averageProcessingTime: number;
  }> {
    try {
      // Get risk stats from assessment service
      const riskStats = await this.riskAssessmentClient.getRiskStats(token, timeframe);
      
      // Calculate status distribution
      const byStatus: Record<ApplicationStatus, number> = {
        'DRAFT': 0,
        'PENDING': 0,
        'REVIEW': 0,
        'APPROVED': 0,
        'DECLINED': 0,
        'WITHDRAWN': 0,
        'EXPIRED': 0
      };
      
      // Mock some data based on risk stats
      const total = riskStats.totalApplications;
      const approved = Math.floor(total * riskStats.approvalRate);
      const declined = Math.floor(total * (1 - riskStats.approvalRate) * 0.6);
      const withdrawn = Math.floor(total * 0.1);
      const pending = total - approved - declined - withdrawn;
      
      byStatus.APPROVED = approved;
      byStatus.DECLINED = declined;
      byStatus.WITHDRAWN = withdrawn;
      byStatus.PENDING = pending;
      
      return {
        total,
        byStatus,
        byProduct: riskStats.productTypeBreakdown,
        approvalRate: riskStats.approvalRate,
        averageAmount: 25000, // Mock average
        averageProcessingTime: 2.5 // Days
      };
    } catch (error) {
      logger.error('Get application stats failed', { error });
      return {
        total: 0,
        byStatus: {
          'DRAFT': 0,
          'PENDING': 0,
          'REVIEW': 0,
          'APPROVED': 0,
          'DECLINED': 0,
          'WITHDRAWN': 0,
          'EXPIRED': 0
        },
        byProduct: {
          'PERSONAL_LOAN': 0,
          'MORTGAGE': 0,
          'AUTO_LOAN': 0,
          'CREDIT_CARD': 0
        },
        approvalRate: 0,
        averageAmount: 0,
        averageProcessingTime: 0
      };
    }
  }
}

// Singleton instance
let applicationServiceInstance: ApplicationService | null = null;

export function getApplicationService(): ApplicationService {
  if (!applicationServiceInstance) {
    applicationServiceInstance = new ApplicationService();
  }
  return applicationServiceInstance;
}