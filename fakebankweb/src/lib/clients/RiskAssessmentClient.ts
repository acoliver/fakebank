import { env } from '@lib/env';
import { logger } from '@utils/logger';
import { BaseError, NotFoundError, AuthenticationError } from '@utils/errors';
import type { 
  RiskAssessment,
  CreditApplication,
  ProductType,
  ApplicationStatus,
  PaginatedResponse,
  PaginationParams
} from '@/types';

/**
 * Client wrapper for Risk Assessment Service API
 */
export class RiskAssessmentClient {
  private baseUrl: string;
  private headers: Record<string, string>;

  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl || env.RISKASSESSMENT_SERVICE_URL;
    this.headers = {
      'Content-Type': 'application/json'
    };
  }

  /**
   * Make HTTP request to risk assessment service
   */
  private async request<T>(
    method: string,
    path: string,
    token: string,
    body?: any
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const options: RequestInit = {
      method,
      headers: {
        ...this.headers,
        'Authorization': `Bearer ${token}`
      }
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    try {
      const response = await fetch(url, options);
      
      if (!response.ok) {
        if (response.status === 401) {
          throw new AuthenticationError('Unauthorized');
        }
        if (response.status === 404) {
          throw new NotFoundError('Resource not found');
        }
        
        const error = await response.text();
        throw new BaseError(
          `Risk assessment service error: ${error}`,
          'RISK_SERVICE_ERROR',
          response.status
        );
      }

      if (response.status === 204) {
        return undefined as unknown as T;
      }

      return await response.json();
    } catch (error) {
      if (error instanceof BaseError) {
        throw error;
      }
      logger.error('Risk assessment request failed', { error, method, path });
      throw new BaseError(
        'Failed to communicate with risk assessment service',
        'RISK_SERVICE_COMMUNICATION_ERROR',
        500,
        error as Error
      );
    }
  }

  /**
   * Create a new credit application
   */
  async createApplication(
    token: string, 
    application: Partial<CreditApplication>
  ): Promise<CreditApplication> {
    // Risk assessment service expects assessment requests, not applications
    // Applications are managed by this service (fakebankweb)
    // Return a mock application for now
    const newApplication: CreditApplication = {
      id: `app-${Date.now()}`,
      consumerId: application.consumerId!,
      productType: application.productType!,
      requestedAmount: application.requestedAmount!,
      term: application.term,
      purpose: application.purpose,
      status: 'DRAFT',
      createdAt: new Date(),
      updatedAt: new Date(),
      metadata: application.metadata || {}
    };
    
    logger.info('Created mock application', { applicationId: newApplication.id });
    return newApplication;
  }

  /**
   * Get application by ID
   */
  async getApplication(token: string, applicationId: string): Promise<CreditApplication> {
    // Applications are managed locally, not by risk assessment service
    throw new NotFoundError('Application not found');
  }

  /**
   * Update application
   */
  async updateApplication(
    token: string,
    applicationId: string,
    updates: Partial<CreditApplication>
  ): Promise<CreditApplication> {
    // Applications are managed locally
    // Return mock updated application
    return {
      id: applicationId,
      consumerId: updates.consumerId || 'consumer-123',
      productType: updates.productType || 'PERSONAL_LOAN',
      requestedAmount: updates.requestedAmount || 10000,
      term: updates.term,
      purpose: updates.purpose,
      status: updates.status || 'DRAFT',
      createdAt: new Date(),
      updatedAt: new Date(),
      metadata: updates.metadata || {}
    };
  }

  /**
   * Submit application for assessment
   */
  async submitApplication(token: string, applicationId: string): Promise<RiskAssessment> {
    try {
      // Create assessment request for risk assessment service
      const assessmentRequest = {
        applicationId,
        consumerId: 'consumer-123', // Would come from application
        productType: 'PERSONAL_LOAN',
        requestedAmount: 25000,
        purpose: 'Debt consolidation',
        term: 60
      };
      
      const response = await this.request<any>(
        'POST',
        '/api/v1/risk-assessment',
        token,
        assessmentRequest
      );
      
      return this.mapToRiskAssessment(response);
    } catch (error) {
      logger.error('Submit application failed', { error, applicationId });
      throw error;
    }
  }

  /**
   * Get risk assessment for application
   */
  async getAssessment(token: string, applicationId: string): Promise<RiskAssessment> {
    try {
      const response = await this.request<any>(
        'GET',
        `/api/v1/risk-assessment/${applicationId}`,
        token
      );
      
      return this.mapToRiskAssessment(response);
    } catch (error) {
      logger.error('Get assessment failed', { error, applicationId });
      throw error;
    }
  }

  /**
   * Get applications by consumer
   */
  async getApplicationsByConsumer(
    token: string,
    consumerId: string,
    pagination?: PaginationParams
  ): Promise<PaginatedResponse<CreditApplication>> {
    try {
      // Get assessments from risk service
      const assessments = await this.request<any[]>(
        'GET',
        `/api/v1/risk-assessment/consumer/${consumerId}`,
        token
      );
      
      // Convert to applications
      const applications = assessments.map(a => this.mapToApplication(a));
      
      return {
        data: applications,
        total: applications.length,
        page: pagination?.page || 1,
        limit: pagination?.pageSize || 20,
        totalPages: 1
      };
    } catch (error) {
      logger.error('Get applications by consumer failed', { error, consumerId });
      return {
        data: [],
        total: 0,
        page: 1,
        limit: 20,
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
    // Applications are managed locally, return empty for now
    return {
      data: [],
      total: 0,
      page: pagination?.page || 1,
      limit: pagination?.pageSize || 20,
      totalPages: 0
    };
  }

  /**
   * Calculate preliminary risk score
   */
  async calculatePreliminaryRisk(
    token: string,
    data: {
      consumerId: string;
      productType: ProductType;
      requestedAmount: number;
      term?: number;
    }
  ): Promise<{
    preliminaryScore: number;
    estimatedRiskLevel: RiskAssessment['riskLevel'];
    requiredDocuments: string[];
  }> {
    // Mock preliminary assessment
    const score = Math.random() * 10;
    let riskLevel: RiskAssessment['riskLevel'];
    
    if (score < 3) riskLevel = 'LOW';
    else if (score < 7) riskLevel = 'MEDIUM';
    else riskLevel = 'HIGH';
    
    const requiredDocuments = [
      'Proof of income',
      'Bank statements (3 months)',
      'Valid ID'
    ];
    
    if (data.productType === 'MORTGAGE') {
      requiredDocuments.push('Property appraisal');
      requiredDocuments.push('Property insurance');
    }
    
    if (data.requestedAmount > 50000) {
      requiredDocuments.push('Tax returns (2 years)');
    }
    
    return {
      preliminaryScore: score,
      estimatedRiskLevel: riskLevel,
      requiredDocuments
    };
  }

  /**
   * Override risk assessment (SUPERVISOR only)
   */
  async overrideAssessment(
    token: string,
    assessmentId: string,
    override: {
      recommendation: RiskAssessment['recommendation'];
      reason: string;
      overriddenBy: string;
    }
  ): Promise<RiskAssessment> {
    // Mock override - in real implementation would update the assessment
    return {
      id: assessmentId,
      applicationId: `app-${assessmentId}`,
      consumerId: 'consumer-123',
      riskScore: 5.0,
      riskLevel: 'MEDIUM',
      recommendation: override.recommendation,
      factors: [
        {
          category: 'OVERRIDE',
          description: override.reason,
          impact: 0,
          weight: 0
        }
      ],
      requiredDocuments: [],
      assessedAt: new Date(),
      assessedBy: 'system'
    };
  }

  /**
   * Get risk assessment statistics
   */
  async getRiskStats(token: string, timeframe?: { from: Date; to: Date }): Promise<{
    totalApplications: number;
    approvalRate: number;
    averageRiskScore: number;
    riskDistribution: Record<RiskAssessment['riskLevel'], number>;
    productTypeBreakdown: Record<ProductType, number>;
  }> {
    // Return mock statistics
    return {
      totalApplications: 1247,
      approvalRate: 0.68,
      averageRiskScore: 4.2,
      riskDistribution: {
        'LOW': 423,
        'MEDIUM': 567,
        'HIGH': 257,
        'VERY_HIGH': 0
      },
      productTypeBreakdown: {
        'PERSONAL_LOAN': 456,
        'MORTGAGE': 234,
        'AUTO_LOAN': 345,
        'CREDIT_CARD': 212
      }
    };
  }

  /**
   * Withdraw application
   */
  async withdrawApplication(
    token: string,
    applicationId: string,
    reason: string
  ): Promise<CreditApplication> {
    // Mock withdrawal
    return {
      id: applicationId,
      consumerId: 'consumer-123',
      productType: 'PERSONAL_LOAN',
      requestedAmount: 10000,
      purpose: 'General purpose',
      status: 'WITHDRAWN',
      withdrawnAt: new Date(),
      withdrawalReason: reason,
      createdAt: new Date(),
      updatedAt: new Date(),
      metadata: {}
    };
  }

  /**
   * Map risk assessment response to internal format
   */
  private mapToRiskAssessment(response: any): RiskAssessment {
    return {
      id: response.id,
      applicationId: response.applicationId,
      consumerId: response.consumerId,
      riskScore: response.riskScore,
      riskLevel: this.mapRiskLevel(response.riskScore),
      recommendation: this.mapRecommendation(response.riskScore),
      factors: response.factors || [],
      requiredDocuments: response.requiredDocuments || [],
      assessedAt: new Date(response.assessedAt || response.createdAt),
      assessedBy: response.assessedBy || 'system'
    };
  }

  /**
   * Map assessment to application
   */
  private mapToApplication(assessment: any): CreditApplication {
    return {
      id: assessment.applicationId,
      consumerId: assessment.consumerId,
      productType: assessment.productType || 'PERSONAL_LOAN',
      requestedAmount: assessment.requestedAmount || 0,
      term: assessment.term,
      purpose: assessment.purpose,
      status: assessment.status || 'PENDING',
      createdAt: new Date(assessment.createdAt),
      updatedAt: new Date(assessment.updatedAt || assessment.createdAt),
      metadata: {}
    };
  }

  /**
   * Map risk score to risk level
   */
  private mapRiskLevel(score: number): RiskAssessment['riskLevel'] {
    if (score <= 3) return 'LOW';
    if (score <= 7) return 'MEDIUM';
    return 'HIGH';
  }

  /**
   * Map risk score to recommendation
   */
  private mapRecommendation(score: number): RiskAssessment['recommendation'] {
    if (score <= 3) return 'APPROVE';
    if (score <= 7) return 'REVIEW';
    return 'DECLINE';
  }
}