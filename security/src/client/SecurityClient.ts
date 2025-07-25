import { 
  LoginResponse, 
  TokenVerificationResponse, 
  UserInfo, 
  CreateUserRequest, 
  UpdateUserRequest 
} from './types.js';

export interface SecurityClientConfig {
  baseUrl: string;
  timeout?: number;
}

export class SecurityClient {
  private baseUrl: string;
  private timeout: number;

  public constructor(config: SecurityClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
    this.timeout = config.timeout || 30000;
  }

  private async makeRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers
        }
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Request failed: ${response.status} ${response.statusText} - ${errorBody}`);
      }

      return await response.json() as T;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  public async login(username: string, password: string): Promise<LoginResponse> {
    return await this.makeRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
  }

  public async refresh(token: string): Promise<LoginResponse> {
    return await this.makeRequest<LoginResponse>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ token })
    });
  }

  public async verifyToken(token: string): Promise<TokenVerificationResponse> {
    return await this.makeRequest<TokenVerificationResponse>('/auth/verify', {
      method: 'POST',
      body: JSON.stringify({ token })
    });
  }

  public async getUser(id: string, token: string): Promise<UserInfo> {
    return await this.makeRequest<UserInfo>(`/users/${id}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
  }

  public async listUsers(token: string): Promise<UserInfo[]> {
    return await this.makeRequest<UserInfo[]>('/users', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
  }

  public async createUser(data: CreateUserRequest, token: string): Promise<UserInfo> {
    return await this.makeRequest<UserInfo>('/users', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
  }

  public async updateUser(id: string, data: UpdateUserRequest, token: string): Promise<UserInfo> {
    return await this.makeRequest<UserInfo>(`/users/${id}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
  }

  public async deactivateUser(id: string, token: string): Promise<void> {
    await this.makeRequest<void>(`/users/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
  }
}