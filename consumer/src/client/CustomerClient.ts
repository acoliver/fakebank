import type { CustomerResponse, CreateCustomerRequest, UpdateCustomerRequest, CustomerSearchRequest, PaginatedData, ApiResponse } from '@shared/types';

export interface CustomerClientConfig {
  baseUrl: string;
  apiKey: string;
  timeout?: number;
}

export class CustomerClient {
  private config: CustomerClientConfig;
  private defaultHeaders: Record<string, string>;

  constructor(config: CustomerClientConfig) {
    this.config = {
      timeout: 30000,
      ...config
    };
    this.defaultHeaders = {
      'Content-Type': 'application/json',
      'Authorization': config.apiKey
    };
  }

  public async createCustomer(data: CreateCustomerRequest): Promise<CustomerResponse> {
    const response = await this.request<ApiResponse<CustomerResponse>>('POST', '/api/v1/customers', data);
    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to create customer');
    }
    return response.data;
  }

  public async getCustomer(id: string): Promise<CustomerResponse> {
    const response = await this.request<ApiResponse<CustomerResponse>>('GET', `/api/v1/customers/${id}`);
    if (!response.success) {
      throw new Error(response.error?.message || 'Customer not found');
    }
    return response.data;
  }

  public async listCustomers(limit: number = 10, offset: number = 0): Promise<PaginatedData<CustomerResponse>> {
    const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
    const response = await this.request<ApiResponse<PaginatedData<CustomerResponse>>>('GET', `/api/v1/customers?${params}`);
    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to list customers');
    }
    return response.data;
  }

  public async updateCustomer(id: string, data: UpdateCustomerRequest): Promise<CustomerResponse> {
    const response = await this.request<ApiResponse<CustomerResponse>>('PUT', `/api/v1/customers/${id}`, data);
    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to update customer');
    }
    return response.data;
  }

  public async deleteCustomer(id: string): Promise<void> {
    await this.request('DELETE', `/api/v1/customers/${id}`);
  }

  public async purgeCustomer(id: string): Promise<void> {
    await this.request('DELETE', `/api/v1/customers/${id}/purge`);
  }

  public async searchCustomers(criteria: CustomerSearchRequest): Promise<PaginatedData<CustomerResponse>> {
    const response = await this.request<ApiResponse<PaginatedData<CustomerResponse>>>('POST', '/api/v1/customers/search', criteria);
    if (!response.success) {
      throw new Error(response.error?.message || 'Search failed');
    }
    return response.data;
  }

  public async healthCheck(): Promise<boolean> {
    try {
      const response = await this.request<any>('GET', '/api/v1/health');
      return response.status === 'healthy';
    } catch {
      return false;
    }
  }

  private async request<T>(method: string, path: string, data?: unknown): Promise<T> {
    const url = `${this.config.baseUrl}${path}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout!);
    
    try {
      const options: RequestInit = {
        method,
        headers: this.defaultHeaders,
        signal: controller.signal
      };
      
      if (data) {
        options.body = JSON.stringify(data);
      }
      
      const response = await fetch(url, options);
      
      clearTimeout(timeoutId);
      
      if (response.status === 204) {
        return {} as T;
      }
      
      const responseData = await response.json();
      
      if (!response.ok) {
        this.handleError(responseData);
      }
      
      return responseData as T;
    } catch (error: any) {
      clearTimeout(timeoutId);
      
      if (error.name === 'AbortError') {
        throw new Error('Request timeout');
      }
      
      throw new Error(`Network error: ${error.message}`);
    }
  }

  private handleError(error: any): never {
    if (error.error?.message) {
      const err = new Error(error.error.message) as any;
      err.field = error.error.field;
      throw err;
    }
    
    if (error.message) {
      throw new Error(error.message);
    }
    
    throw new Error('Unknown error occurred');
  }
}