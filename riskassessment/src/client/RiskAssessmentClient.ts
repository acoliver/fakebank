import type {
  ProductType,
  RiskAssessment,
  RiskAssessmentClientConfig,
  HealthCheckResponse,
  ErrorResponse
} from './types.js';

export class RiskAssessmentClient {
  private readonly baseUrl: string;
  private readonly getToken: () => Promise<string>;
  private readonly timeout: number;
  private readonly retryAttempts: number;
  private readonly retryDelay: number;

  constructor(config: RiskAssessmentClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
    this.getToken = config.getToken;
    this.timeout = config.timeout ?? 30000;
    this.retryAttempts = config.retryAttempts ?? 3;
    this.retryDelay = config.retryDelay ?? 1000;
  }

  private async makeRequest<T>(
    method: string,
    path: string,
    body?: any,
    attempt = 1
  ): Promise<T> {
    try {
      const token = await this.getToken();
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        try {
          const error = await response.json() as ErrorResponse;
          errorMessage = `${error.error}: ${error.message}`;
        } catch {
          // Response might not be JSON
        }
        throw new Error(errorMessage);
      }

      return await response.json() as T;
    } catch (error) {
      if (attempt < this.retryAttempts) {
        await new Promise(resolve => setTimeout(resolve, this.retryDelay * attempt));
        return this.makeRequest<T>(method, path, body, attempt + 1);
      }
      throw error;
    }
  }

  public async createAssessment(
    consumerId: string,
    productType: ProductType
  ): Promise<RiskAssessment> {
    return this.makeRequest<RiskAssessment>(
      'POST',
      '/api/v1/risk-assessment',
      { consumerId, productType }
    );
  }

  public async getAssessment(id: string): Promise<RiskAssessment> {
    return this.makeRequest<RiskAssessment>(
      'GET',
      `/api/v1/risk-assessment/${id}`
    );
  }

  public async getLatestAssessment(
    consumerId: string
  ): Promise<RiskAssessment | null> {
    const assessments = await this.makeRequest<RiskAssessment[]>(
      'GET',
      `/api/v1/risk-assessment/consumer/${consumerId}`
    );
    
    if (assessments.length === 0) {
      return null;
    }
    
    return assessments.reduce((latest, current) => {
      return new Date(current.assessmentDate) > new Date(latest.assessmentDate) 
        ? current 
        : latest;
    });
  }

  public async getAssessmentHistory(
    consumerId: string,
    days?: number
  ): Promise<RiskAssessment[]> {
    const params = days ? `?days=${days}` : '';
    return this.makeRequest<RiskAssessment[]>(
      'GET',
      `/api/v1/risk-assessment/history/${consumerId}${params}`
    );
  }

  public async checkHealth(): Promise<HealthCheckResponse> {
    return this.makeRequest<HealthCheckResponse>(
      'GET',
      '/health'
    );
  }
}