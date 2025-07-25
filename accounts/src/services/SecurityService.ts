import { SecurityClient } from '@fakebank/security-client';
import { config } from '@config/index';
import { JwtPayload, TokenValidationResponse } from '@app-types/security.types';
import { ServiceUnavailableError } from '@utils/errors';
import { logger } from '@utils/logger';

export class SecurityService {
  private client: SecurityClient;

  constructor() {
    this.client = new SecurityClient({
      baseUrl: config.services.security.baseUrl,
      timeout: config.services.security.timeout,
    });
  }

  public async validateToken(token: string): Promise<TokenValidationResponse> {
    logger.info('Validating token with security service');
    
    try {
      const result = await this.client.verifyToken(token);
      logger.info('Token validation completed', { valid: result.valid });
      
      // Map TokenVerificationResponse to TokenValidationResponse
      return {
        valid: result.valid,
        payload: result.user ? {
          sub: result.user.id,
          username: result.user.username,
          roles: [result.user.role], // Convert single role to array
          iat: 0,
          exp: 0
        } : undefined,
        error: result.error || (!result.valid ? 'Invalid token' : undefined)
      };
    } catch (error) {
      logger.error('Error validating token', { error });
      if (error instanceof Error && error.message.includes('Service unavailable')) {
        throw new ServiceUnavailableError('Security');
      }
      throw error;
    }
  }

  public async checkServiceHealth(): Promise<boolean> {
    logger.info('Checking security service health');
    
    try {
      // SecurityClient doesn't have checkHealth, use makeRequest directly
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      const response = await fetch(`${config.services.security.baseUrl}/api/v1/health`, {
        method: 'GET',
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      const isHealthy = response.ok;
      logger.info('Security service health check result', { isHealthy });
      return isHealthy;
    } catch (error) {
      logger.error('Security service health check failed', { error });
      return false;
    }
  }

  public async initialize(): Promise<void> {
    logger.info('Initializing security service connection');
    const isHealthy = await this.checkServiceHealth();
    if (!isHealthy) {
      throw new ServiceUnavailableError('Security');
    }
    logger.info('Security service connection established');
  }

  public async extractTokenFromHeader(authHeader?: string): Promise<string | null> {
    if (!authHeader) {
      return null;
    }
    
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return null;
    }
    
    return parts[1];
  }
}