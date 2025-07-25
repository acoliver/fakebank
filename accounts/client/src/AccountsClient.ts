import type {
  Account,
  AccountSnapshot,
  CreateAccountDto,
  UpdateAccountDto,
  AccountSearchParams,
  AccountHistoryParams,
  PaginatedResponse,
  AccountsClientConfig,
  ErrorResponse,
} from './types';
import {
  AccountsClientError,
  NetworkError,
  TimeoutError,
  createErrorFromResponse,
} from './errors';

export class AccountsClient {
  private baseUrl: string;
  private token?: string;
  private timeout: number;
  private headers: Record<string, string>;

  constructor(config: AccountsClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, ''); // Remove trailing slash
    this.token = config.token;
    this.timeout = config.timeout || 30000;
    this.headers = {
      'Content-Type': 'application/json',
      ...config.headers,
    };
  }

  /**
   * Set or update the authentication token
   */
  public setToken(token: string): void {
    this.token = token;
  }

  /**
   * Clear the authentication token
   */
  public clearToken(): void {
    this.token = undefined;
  }

  /**
   * Create a new account
   * Requires BRANCH_MANAGER or SUPERVISOR role
   */
  public async createAccount(data: CreateAccountDto): Promise<Account> {
    return this.request<Account>('/accounts', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  /**
   * Get all accounts with pagination
   */
  public async getAccounts(page = 1, pageSize = 20): Promise<PaginatedResponse<Account>> {
    const params = new URLSearchParams({
      page: page.toString(),
      pageSize: pageSize.toString(),
    });
    return this.request<PaginatedResponse<Account>>(`/accounts?${params}`);
  }

  /**
   * Search accounts with filters
   */
  public async searchAccounts(params: AccountSearchParams): Promise<PaginatedResponse<Account>> {
    return this.request<PaginatedResponse<Account>>('/accounts/search', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  /**
   * Get account by ID
   */
  public async getAccountById(id: string): Promise<Account> {
    return this.request<Account>(`/accounts/${id}`);
  }

  /**
   * Get account by account number
   */
  public async getAccountByNumber(accountNumber: string): Promise<Account> {
    return this.request<Account>(`/accounts/by-number/${accountNumber}`);
  }

  /**
   * Get accounts by consumer ID
   */
  public async getAccountsByConsumer(consumerId: string): Promise<Account[]> {
    return this.request<Account[]>(`/accounts/consumer/${consumerId}`);
  }

  /**
   * Update an account
   * Requires BRANCH_MANAGER or SUPERVISOR role
   */
  public async updateAccount(id: string, data: UpdateAccountDto): Promise<Account> {
    return this.request<Account>(`/accounts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  /**
   * Delete an account
   * Requires SUPERVISOR role
   */
  public async deleteAccount(id: string): Promise<void> {
    await this.request<void>(`/accounts/${id}`, {
      method: 'DELETE',
    });
  }

  /**
   * Get account history (snapshots)
   */
  public async getAccountHistory(
    id: string,
    params?: AccountHistoryParams
  ): Promise<AccountSnapshot[]> {
    const queryParams = new URLSearchParams();
    if (params?.startDate) queryParams.set('startDate', params.startDate);
    if (params?.endDate) queryParams.set('endDate', params.endDate);
    if (params?.limit) queryParams.set('limit', params.limit.toString());

    const query = queryParams.toString();
    const url = query ? `/accounts/${id}/history?${query}` : `/accounts/${id}/history`;
    
    return this.request<AccountSnapshot[]>(url);
  }

  /**
   * Internal request method with automatic token injection and error handling
   */
  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    const headers: Record<string, string> = {
      ...this.headers,
      ...(options.headers as Record<string, string> || {}),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        let errorData: ErrorResponse | undefined;
        try {
          errorData = await response.json() as ErrorResponse;
        } catch {
          // Ignore JSON parse errors
        }
        throw createErrorFromResponse(response, errorData);
      }

      // Handle 204 No Content
      if (response.status === 204) {
        return undefined as unknown as T;
      }

      return await response.json() as T;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof AccountsClientError) {
        throw error;
      }

      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new TimeoutError(this.timeout);
        }
        throw new NetworkError(error.message, error);
      }

      throw new AccountsClientError('Unknown error occurred');
    }
  }
}