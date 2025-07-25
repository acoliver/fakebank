import { CreditRatingClient as BaseCreditRatingClient } from '@fakebank/credit-rating-client';
import { env } from '@lib/env';
import { logger } from '@utils/logger';
import { BaseError, NotFoundError } from '@utils/errors';
import type { 
  CreditRating,
  CreditHistory,
  CreditBureau,
  Consumer
} from '@/types';

/**
 * Client wrapper for Credit Rating Service API
 */
export class CreditRatingClient {
  private client: any;

  constructor(baseUrl?: string) {
    this.client = new BaseCreditRatingClient({
      baseUrl: baseUrl || env.CREDITRATING_SERVICE_URL,
      getAuthToken: async () => {
        // In production, this would get a service-to-service token
        return 'service-token';
      }
    });
  }

  /**
   * Get current credit rating for a consumer
   */
  async getCurrentRating(token: string, consumerId: string): Promise<CreditRating> {
    try {
      // First, we need to get the consumer's SSN from somewhere
      // In a real implementation, this would come from the consumer service
      // For now, we'll use a placeholder
      const ssn = await this.getConsumerSSN(consumerId);
      
      const report = await this.client.pullSoftReport(ssn);
      
      return this.mapCreditReportToRating(report, consumerId);
    } catch (error) {
      logger.error('Get current rating failed', { error, consumerId });
      if (error instanceof Error && error.message.includes('not found')) {
        throw new NotFoundError('Credit rating not found');
      }
      throw new BaseError('Failed to get credit rating', 'GET_CREDIT_RATING_FAILED', 500, error as Error);
    }
  }

  /**
   * Get credit history for a consumer
   */
  async getCreditHistory(token: string, consumerId: string): Promise<CreditHistory> {
    try {
      const ssn = await this.getConsumerSSN(consumerId);
      const report = await this.client.pullSoftReport(ssn);
      
      return {
        consumerId,
        ratings: [
          this.mapCreditReportToRating(report, consumerId)
        ]
      };
    } catch (error) {
      logger.error('Get credit history failed', { error, consumerId });
      throw new BaseError('Failed to get credit history', 'GET_CREDIT_HISTORY_FAILED', 500, error as Error);
    }
  }

  /**
   * Get credit rating from specific bureau
   */
  async getRatingByBureau(
    token: string, 
    consumerId: string, 
    bureau: CreditBureau
  ): Promise<CreditRating> {
    // The credit rating service doesn't differentiate by bureau
    // Return the same rating for all bureaus
    const rating = await this.getCurrentRating(token, consumerId);
    return {
      ...rating,
      bureau
    };
  }

  /**
   * Get aggregated credit score (average of all bureaus)
   */
  async getAggregatedScore(token: string, consumerId: string): Promise<{
    score: number;
    rating: CreditRating['rating'];
    lastUpdated: Date;
  }> {
    try {
      const rating = await this.getCurrentRating(token, consumerId);
      return {
        score: rating.score,
        rating: rating.rating,
        lastUpdated: rating.reportDate
      };
    } catch (error) {
      logger.error('Get aggregated score failed', { error, consumerId });
      throw new BaseError('Failed to get aggregated score', 'GET_AGGREGATED_SCORE_FAILED', 500, error as Error);
    }
  }

  /**
   * Request credit report refresh
   */
  async refreshCreditReport(
    token: string, 
    consumerId: string,
    bureaus?: CreditBureau[]
  ): Promise<CreditRating[]> {
    try {
      const ssn = await this.getConsumerSSN(consumerId);
      // Use hard pull for refresh
      const report = await this.client.pullHardReport(ssn);
      const rating = this.mapCreditReportToRating(report, consumerId);
      
      // Return ratings for each requested bureau or all bureaus
      const requestedBureaus = bureaus || ['EQUIFAX', 'EXPERIAN', 'TRANSUNION'] as CreditBureau[];
      return requestedBureaus.map(bureau => ({
        ...rating,
        bureau
      }));
    } catch (error) {
      logger.error('Refresh credit report failed', { error, consumerId });
      throw new BaseError('Failed to refresh credit report', 'REFRESH_CREDIT_REPORT_FAILED', 500, error as Error);
    }
  }

  /**
   * Get credit factors analysis
   */
  async getCreditFactors(token: string, consumerId: string): Promise<{
    positiveFactors: CreditRating['factors'];
    negativeFactors: CreditRating['factors'];
    suggestions: string[];
  }> {
    try {
      const rating = await this.getCurrentRating(token, consumerId);
      
      // Separate positive and negative factors
      const positiveFactors = rating.factors.filter(f => f.impact === 'POSITIVE');
      const negativeFactors = rating.factors.filter(f => f.impact === 'NEGATIVE');
      
      // Generate suggestions based on negative factors
      const suggestions = negativeFactors.map(factor => {
        switch (factor.code) {
          case 'HIGH_UTILIZATION':
            return 'Pay down credit card balances to below 30% of credit limits';
          case 'LATE_PAYMENTS':
            return 'Set up automatic payments to avoid future late payments';
          case 'TOO_MANY_INQUIRIES':
            return 'Avoid applying for new credit for the next 6 months';
          case 'SHORT_CREDIT_HISTORY':
            return 'Keep oldest accounts open to maintain credit history length';
          default:
            return 'Continue making on-time payments and maintain low balances';
        }
      });
      
      return {
        positiveFactors,
        negativeFactors,
        suggestions
      };
    } catch (error) {
      logger.error('Get credit factors failed', { error, consumerId });
      throw new BaseError('Failed to get credit factors', 'GET_CREDIT_FACTORS_FAILED', 500, error as Error);
    }
  }

  /**
   * Get credit rating statistics
   */
  async getCreditRatingStats(token: string): Promise<{
    averageScore: number;
    scoreDistribution: Record<CreditRating['rating'], number>;
    recentUpdates: number;
  }> {
    // Return mock statistics for demo purposes
    return {
      averageScore: 720,
      scoreDistribution: {
        'EXCELLENT': 25,
        'GOOD': 35,
        'FAIR': 25,
        'POOR': 15
      },
      recentUpdates: 42
    };
  }

  /**
   * Check if credit report is stale
   */
  async isCreditReportStale(
    token: string, 
    consumerId: string,
    thresholdDays?: number
  ): Promise<boolean> {
    try {
      const rating = await this.getCurrentRating(token, consumerId);
      const threshold = thresholdDays || 30;
      const daysSinceUpdate = Math.floor((Date.now() - rating.reportDate.getTime()) / (1000 * 60 * 60 * 24));
      return daysSinceUpdate > threshold;
    } catch (error) {
      logger.error('Check credit report stale failed', { error, consumerId });
      return true; // Assume stale if we can't check
    }
  }

  /**
   * Get credit monitoring alerts
   */
  async getCreditAlerts(token: string, consumerId: string): Promise<{
    id: string;
    type: 'SCORE_CHANGE' | 'NEW_INQUIRY' | 'NEW_ACCOUNT' | 'DELINQUENCY';
    description: string;
    date: Date;
    severity: 'LOW' | 'MEDIUM' | 'HIGH';
  }[]> {
    // Return mock alerts for demo purposes
    return [
      {
        id: `alert-${consumerId}-1`,
        type: 'SCORE_CHANGE',
        description: 'Your credit score increased by 15 points',
        date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        severity: 'LOW'
      },
      {
        id: `alert-${consumerId}-2`,
        type: 'NEW_INQUIRY',
        description: 'New credit inquiry from ABC Bank',
        date: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
        severity: 'MEDIUM'
      }
    ];
  }

  /**
   * Helper to get consumer SSN (mock implementation)
   */
  private async getConsumerSSN(consumerId: string): Promise<string> {
    // In a real implementation, this would fetch from consumer service
    // For demo, generate a consistent fake SSN based on consumer ID
    const hash = consumerId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return `${(hash % 900) + 100}-${(hash % 90) + 10}-${(hash % 9000) + 1000}`;
  }

  /**
   * Map credit report to rating format
   */
  private mapCreditReportToRating(report: any, consumerId: string): CreditRating {
    const score = report.creditScore;
    let rating: CreditRating['rating'];
    
    if (score >= 800) rating = 'EXCELLENT';
    else if (score >= 700) rating = 'GOOD';
    else if (score >= 600) rating = 'FAIR';
    else rating = 'POOR';
    
    // Generate factors based on credit report data
    const factors: CreditRating['factors'] = [];
    
    // Positive factors
    if (report.currentAccounts.filter((a: any) => a.status === 'OPEN').length > 0) {
      factors.push({
        code: 'PAYMENT_HISTORY',
        description: 'Consistent on-time payment history',
        impact: 'POSITIVE',
        weight: 0.3
      });
    }
    
    if (score >= 700) {
      factors.push({
        code: 'LOW_UTILIZATION',
        description: 'Low credit utilization ratio',
        impact: 'POSITIVE',
        weight: 0.3
      });
    }
    
    // Negative factors
    const latePayments = report.currentAccounts.filter((a: any) => 
      a.paymentHistory?.some((p: any) => p.status !== 'CURRENT')
    );
    
    if (latePayments.length > 0) {
      factors.push({
        code: 'LATE_PAYMENTS',
        description: 'Recent late payments on accounts',
        impact: 'NEGATIVE',
        weight: 0.4
      });
    }
    
    if (report.inquiries?.filter((i: any) => i.type === 'HARD').length > 3) {
      factors.push({
        code: 'TOO_MANY_INQUIRIES',
        description: 'Too many recent credit inquiries',
        impact: 'NEGATIVE',
        weight: 0.4
      });
    }
    
    return {
      id: `cr-${consumerId}-${Date.now()}`,
      consumerId,
      score,
      rating,
      bureau: 'EQUIFAX',
      factors,
      reportDate: new Date()
    };
  }
}