import { AuthenticationError, ValidationError } from '@utils/errors';
import { SecurityClient } from '@lib/clients';
import { logger } from '@utils/logger';
import type { User, LoginRequest, LoginResponse, AuthToken, Role } from '@/types';

// Token storage keys
const TOKEN_KEY = 'fakebank_auth_token';
const REFRESH_TOKEN_KEY = 'fakebank_refresh_token';
const USER_KEY = 'fakebank_user';

/**
 * Authentication service handling user sessions and permissions
 */
export class AuthService {
  public securityClient: SecurityClient;
  private currentUser: User | null = null;
  public token: AuthToken | null = null;

  constructor() {
    this.securityClient = new SecurityClient();
    // Initialize from storage on creation
    this.loadFromStorage();
  }

  /**
   * Authenticate user with credentials
   */
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    try {
      if (!credentials.username || !credentials.password) {
        throw new ValidationError({
          general: ['Username and password are required']
        });
      }

      logger.info('Attempting login', { username: credentials.username });
      
      const response = await this.securityClient.login(credentials);
      
      // Store auth data
      this.currentUser = response.user;
      this.token = response.token;
      this.saveToStorage();
      
      logger.info('Login successful', { userId: response.user.id });
      
      return response;
    } catch (error) {
      logger.error('Login failed', { error });
      this.clearAuth();
      throw error;
    }
  }

  /**
   * Logout current user
   */
  async logout(): Promise<void> {
    try {
      const token = this.getToken();
      if (token) {
        await this.securityClient.logout(token);
      }
    } catch (error) {
      logger.error('Logout error', { error });
    } finally {
      this.clearAuth();
    }
  }

  /**
   * Get current authenticated user
   */
  async getCurrentUser(): Promise<User | null> {
    if (this.currentUser) {
      return this.currentUser;
    }

    const token = this.getToken();
    if (!token) {
      return null;
    }

    try {
      const user = await this.securityClient.getCurrentUser(token);
      this.currentUser = user;
      this.saveToStorage();
      return user;
    } catch (error) {
      logger.error('Failed to get current user', { error });
      this.clearAuth();
      return null;
    }
  }

  /**
   * Refresh authentication token
   */
  async refreshToken(): Promise<AuthToken> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      throw new AuthenticationError('No refresh token available');
    }

    try {
      const newToken = await this.securityClient.refreshToken(refreshToken);
      this.token = newToken;
      this.saveToStorage();
      return newToken;
    } catch (error) {
      logger.error('Token refresh failed', { error });
      this.clearAuth();
      throw new AuthenticationError('Failed to refresh token');
    }
  }

  /**
   * Check if user has required role
   */
  hasRole(role: string): boolean {
    if (!this.currentUser) {
      return false;
    }
    return this.currentUser.roles.some(r => r.name === role);
  }

  /**
   * Check if user has required permission
   */
  hasPermission(permission: string): boolean {
    if (!this.currentUser) {
      return false;
    }
    return this.currentUser.roles.some(role => 
      role.permissions.includes(permission)
    );
  }

  /**
   * Get authentication token from storage
   */
  getToken(): string | null {
    return this.token?.accessToken || null;
  }

  /**
   * Get refresh token from storage
   */
  getRefreshToken(): string | null {
    return this.token?.refreshToken || null;
  }

  /**
   * Store authentication token
   */
  private setToken(token: AuthToken): void {
    this.token = token;
    this.saveToStorage();
  }

  /**
   * Clear authentication data
   */
  private clearAuth(): void {
    this.currentUser = null;
    this.token = null;
    
    // Clear from storage
    if (typeof window !== 'undefined') {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return !!this.getToken() && !!this.currentUser;
  }

  /**
   * Initialize auth state from storage
   */
  async initialize(): Promise<void> {
    this.loadFromStorage();
    
    // Validate token if present
    const token = this.getToken();
    if (token) {
      try {
        const isValid = await this.securityClient.validateToken(token);
        if (!isValid) {
          logger.warn('Stored token is invalid');
          this.clearAuth();
        } else {
          // Refresh user data
          await this.getCurrentUser();
        }
      } catch (error) {
        logger.error('Token validation failed', { error });
        this.clearAuth();
      }
    }
  }

  /**
   * Save auth data to storage
   */
  private saveToStorage(): void {
    if (typeof window === 'undefined') {
      return;
    }

    if (this.token) {
      localStorage.setItem(TOKEN_KEY, this.token.accessToken);
      localStorage.setItem(REFRESH_TOKEN_KEY, this.token.refreshToken);
    }
    
    if (this.currentUser) {
      localStorage.setItem(USER_KEY, JSON.stringify(this.currentUser));
    }
  }

  /**
   * Load auth data from storage
   */
  private loadFromStorage(): void {
    if (typeof window === 'undefined') {
      return;
    }

    const accessToken = localStorage.getItem(TOKEN_KEY);
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    const userJson = localStorage.getItem(USER_KEY);

    if (accessToken && refreshToken) {
      this.token = {
        accessToken,
        refreshToken,
        tokenType: 'Bearer',
        expiresIn: 3600 // Default expiry
      };
    }

    if (userJson) {
      try {
        this.currentUser = JSON.parse(userJson);
      } catch (error) {
        logger.error('Failed to parse stored user', { error });
        localStorage.removeItem(USER_KEY);
      }
    }
  }
}

// Singleton instance
let authServiceInstance: AuthService | null = null;

export function getAuthService(): AuthService {
  if (!authServiceInstance) {
    authServiceInstance = new AuthService();
  }
  return authServiceInstance;
}