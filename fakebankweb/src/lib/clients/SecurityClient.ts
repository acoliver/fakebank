import { SecurityClient as BaseSecurityClient } from '@fakebank/security-client';
import { env } from '@lib/env';
import { logger } from '@utils/logger';
import { BaseError, AuthenticationError, ValidationError } from '@utils/errors';
import type { 
  User, 
  LoginRequest, 
  LoginResponse,
  AuthToken,
  UserRole
} from '@/types';

/**
 * Client wrapper for Security Service API
 */
export class SecurityClient {
  private client: any;

  constructor(baseUrl?: string) {
    this.client = new BaseSecurityClient({
      baseUrl: baseUrl || env.SECURITY_SERVICE_URL
    });
  }

  /**
   * Authenticate user with credentials
   */
  async login(request: LoginRequest): Promise<LoginResponse> {
    try {
      logger.debug('Authenticating user', { username: request.username });
      const response = await this.client.login(request.username, request.password);
      
      return {
        user: {
          id: response.user.id,
          username: response.user.username,
          email: `${response.user.username}@fakebank.com`, // Email not provided by security service
          roles: [{
            id: response.user.role.toLowerCase(),
            name: response.user.role as UserRole,
            permissions: this.getRolePermissions(response.user.role as UserRole)
          }],
          isActive: response.user.isActive,
          createdAt: new Date(),
          updatedAt: response.user.lastLoginAt ? new Date(response.user.lastLoginAt) : new Date()
        },
        token: {
          accessToken: response.token,
          refreshToken: response.token, // Security service doesn't separate refresh tokens
          tokenType: 'Bearer',
          expiresIn: 3600 // 1 hour default
        }
      };
    } catch (error) {
      logger.error('Login failed', { error });
      if (error instanceof Error && error.message.includes('401')) {
        throw new AuthenticationError('Invalid credentials');
      }
      if (error instanceof AuthenticationError) {
        throw error;
      }
      throw new BaseError('Login failed', 'LOGIN_FAILED', 500, error as Error);
    }
  }

  /**
   * Refresh authentication token
   */
  async refreshToken(refreshToken: string): Promise<AuthToken> {
    try {
      const response = await this.client.refresh(refreshToken);
      return {
        accessToken: response.token,
        refreshToken: response.token,
        tokenType: 'Bearer',
        expiresIn: 3600
      };
    } catch (error) {
      logger.error('Token refresh failed', { error });
      throw new AuthenticationError('Token refresh failed');
    }
  }

  /**
   * Logout user and invalidate tokens
   */
  async logout(token: string): Promise<void> {
    // Security service doesn't have a logout endpoint
    // In a real implementation, we would invalidate the token server-side
    logger.info('User logged out');
  }

  /**
   * Get current user information
   */
  async getCurrentUser(token: string): Promise<User> {
    try {
      // Check if mock data is enabled
      if (env.ENABLE_MOCK_DATA === 'true') {
        // Parse mock token to get username
        if (token.startsWith('mock-token-')) {
          const parts = token.split('-');
          const username = parts[2]; // mock-token-{username}-{timestamp}
          
          const mockUsers = [
            { username: 'admin', role: 'SUPERVISOR' as UserRole },
            { username: 'cs_agent1', role: 'CUSTOMER_SERVICE' as UserRole },
            { username: 'manager1', role: 'BRANCH_MANAGER' as UserRole },
            { username: 'analyst1', role: 'INFORMATION' as UserRole },
            { username: 'supervisor', role: 'SUPERVISOR' as UserRole },
            { username: 'cs_agent', role: 'CUSTOMER_SERVICE' as UserRole },
            { username: 'branch_mgr', role: 'BRANCH_MANAGER' as UserRole },
            { username: 'info_analyst', role: 'INFORMATION' as UserRole }
          ];
          
          const user = mockUsers.find(u => u.username === username);
          if (user) {
            return {
              id: `user-${user.username}`,
              username: user.username,
              email: `${user.username}@fakebank.com`,
              roles: [{
                id: user.role.toLowerCase(),
                name: user.role,
                permissions: this.getRolePermissions(user.role)
              }],
              isActive: true,
              createdAt: new Date(),
              updatedAt: new Date()
            };
          }
        }
        throw new AuthenticationError('Invalid mock token');
      }
      
      const verifyResponse = await this.client.verifyToken(token);
      if (!verifyResponse.valid || !verifyResponse.user) {
        throw new AuthenticationError('Invalid token');
      }
      
      return {
        id: verifyResponse.user.id,
        username: verifyResponse.user.username,
        email: `${verifyResponse.user.username}@fakebank.com`,
        roles: [{
          id: verifyResponse.user.role.toLowerCase(),
          name: verifyResponse.user.role as UserRole,
          permissions: this.getRolePermissions(verifyResponse.user.role as UserRole)
        }],
        isActive: verifyResponse.user.isActive,
        createdAt: new Date(),
        updatedAt: verifyResponse.user.lastLoginAt ? new Date(verifyResponse.user.lastLoginAt) : new Date()
      };
    } catch (error) {
      logger.error('Get current user failed', { error });
      throw new AuthenticationError('Failed to get current user');
    }
  }

  /**
   * Validate authentication token
   */
  async validateToken(token: string): Promise<boolean> {
    try {
      // Check if mock data is enabled
      if (env.ENABLE_MOCK_DATA === 'true') {
        // Simple validation for mock tokens
        return token.startsWith('mock-token-');
      }
      
      const response = await this.client.verifyToken(token);
      return response.valid;
    } catch (error) {
      logger.error('Token validation failed', { error });
      return false;
    }
  }

  /**
   * Get all users (SUPERVISOR only)
   */
  async getUsers(token: string): Promise<User[]> {
    try {
      const users = await this.client.listUsers(token);
      return users.map(user => ({
        id: user.id,
        username: user.username,
        email: `${user.username}@fakebank.com`,
        roles: [{
          id: user.role.toLowerCase(),
          name: user.role as UserRole,
          permissions: this.getRolePermissions(user.role as UserRole)
        }],
        isActive: user.isActive,
        createdAt: new Date(),
        updatedAt: user.lastLoginAt ? new Date(user.lastLoginAt) : new Date()
      }));
    } catch (error) {
      logger.error('Get users failed', { error });
      throw new BaseError('Failed to get users', 'GET_USERS_FAILED', 500, error as Error);
    }
  }

  /**
   * Get user by ID (SUPERVISOR only)
   */
  async getUser(token: string, userId: string): Promise<User> {
    try {
      const user = await this.client.getUser(userId, token);
      return {
        id: user.id,
        username: user.username,
        email: `${user.username}@fakebank.com`,
        roles: [{
          id: user.role.toLowerCase(),
          name: user.role as UserRole,
          permissions: this.getRolePermissions(user.role as UserRole)
        }],
        isActive: user.isActive,
        createdAt: new Date(),
        updatedAt: user.lastLoginAt ? new Date(user.lastLoginAt) : new Date()
      };
    } catch (error) {
      logger.error('Get user failed', { error, userId });
      throw new BaseError('Failed to get user', 'GET_USER_FAILED', 500, error as Error);
    }
  }

  /**
   * Create new user (SUPERVISOR only)
   */
  async createUser(token: string, user: Partial<User> & { password: string }): Promise<User> {
    try {
      if (!user.username || !user.password || !user.roles?.[0]) {
        throw new ValidationError({
          general: ['Username, password, and role are required']
        });
      }
      
      const createdUser = await this.client.createUser({
        username: user.username,
        password: user.password,
        role: user.roles[0].name
      }, token);
      
      return {
        id: createdUser.id,
        username: createdUser.username,
        email: user.email || `${createdUser.username}@fakebank.com`,
        roles: [{
          id: createdUser.role.toLowerCase(),
          name: createdUser.role as UserRole,
          permissions: this.getRolePermissions(createdUser.role as UserRole)
        }],
        isActive: createdUser.isActive,
        createdAt: new Date(),
        updatedAt: new Date()
      };
    } catch (error) {
      logger.error('Create user failed', { error });
      throw new BaseError('Failed to create user', 'CREATE_USER_FAILED', 500, error as Error);
    }
  }

  /**
   * Update user (SUPERVISOR only)
   */
  async updateUser(token: string, userId: string, updates: Partial<User>): Promise<User> {
    try {
      const updateData: any = {};
      if (updates.username) updateData.username = updates.username;
      if (updates.roles?.[0]) updateData.role = updates.roles[0].name;
      if (updates.isActive !== undefined) updateData.isActive = updates.isActive;
      
      const updatedUser = await this.client.updateUser(userId, updateData, token);
      
      return {
        id: updatedUser.id,
        username: updatedUser.username,
        email: updates.email || `${updatedUser.username}@fakebank.com`,
        roles: [{
          id: updatedUser.role.toLowerCase(),
          name: updatedUser.role as UserRole,
          permissions: this.getRolePermissions(updatedUser.role as UserRole)
        }],
        isActive: updatedUser.isActive,
        createdAt: new Date(),
        updatedAt: new Date()
      };
    } catch (error) {
      logger.error('Update user failed', { error, userId });
      throw new BaseError('Failed to update user', 'UPDATE_USER_FAILED', 500, error as Error);
    }
  }

  /**
   * Delete user (SUPERVISOR only)
   */
  async deleteUser(token: string, userId: string): Promise<void> {
    try {
      await this.client.deactivateUser(userId, token);
    } catch (error) {
      logger.error('Delete user failed', { error, userId });
      throw new BaseError('Failed to delete user', 'DELETE_USER_FAILED', 500, error as Error);
    }
  }

  /**
   * Revoke user access (SUPERVISOR only)
   */
  async revokeAccess(token: string, userId: string): Promise<void> {
    try {
      await this.client.updateUser(userId, { isActive: false }, token);
    } catch (error) {
      logger.error('Revoke access failed', { error, userId });
      throw new BaseError('Failed to revoke access', 'REVOKE_ACCESS_FAILED', 500, error as Error);
    }
  }

  /**
   * Get permissions for a role
   */
  private getRolePermissions(role: UserRole): string[] {
    const permissions: Record<UserRole, string[]> = {
      'CUSTOMER_SERVICE': ['view_customers', 'create_applications', 'view_applications'],
      'BRANCH_MANAGER': ['view_customers', 'create_applications', 'view_applications', 'approve_applications'],
      'SUPERVISOR': ['view_customers', 'create_applications', 'view_applications', 'approve_applications', 'manage_users', 'view_audit'],
      'INFORMATION': ['view_audit', 'export_audit']
    };
    return permissions[role] || [];
  }
}