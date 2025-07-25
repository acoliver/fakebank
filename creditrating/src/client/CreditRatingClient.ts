import { SearchResult, CreditReport } from '@types';

export interface CreditRatingClientConfig {
  baseUrl: string;
  getAuthToken: () => Promise<string>;
}

export class CreditRatingClient {
  private config: CreditRatingClientConfig;

  constructor(config: CreditRatingClientConfig) {
    this.config = {
      ...config,
      baseUrl: config.baseUrl.endsWith('/') ? config.baseUrl.slice(0, -1) : config.baseUrl
    };
  }

  public async searchConsumers(firstName?: string, lastName?: string): Promise<SearchResult[]> {
    const token = await this.config.getAuthToken();
    
    const response = await fetch(`${this.config.baseUrl}/api/v1/search`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ firstName, lastName })
    });

    if (!response.ok) {
      const error = await response.json() as { error?: { message?: string } };
      throw new Error(error.error?.message || 'Search failed');
    }

    const data = await response.json() as { results: SearchResult[] };
    return data.results;
  }

  public async pullSoftReport(ssn: string): Promise<CreditReport> {
    const token = await this.config.getAuthToken();
    
    const response = await fetch(`${this.config.baseUrl}/api/v1/credit-report/soft`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ ssn })
    });

    if (!response.ok) {
      const error = await response.json() as { error?: { message?: string } };
      throw new Error(error.error?.message || 'Soft pull failed');
    }

    return response.json() as Promise<CreditReport>;
  }

  public async pullHardReport(ssn: string): Promise<CreditReport> {
    const token = await this.config.getAuthToken();
    
    const response = await fetch(`${this.config.baseUrl}/api/v1/credit-report/hard`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ ssn })
    });

    if (!response.ok) {
      const error = await response.json() as { error?: { message?: string } };
      throw new Error(error.error?.message || 'Hard pull failed');
    }

    return response.json() as Promise<CreditReport>;
  }

  public async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${this.config.baseUrl}/api/v1/health`);
      const data = await response.json() as { status: string };
      return data.status === 'healthy';
    } catch {
      return false;
    }
  }
}