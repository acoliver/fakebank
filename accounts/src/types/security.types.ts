export type UserRole = 'CUSTOMER_SERVICE' | 'BRANCH_MANAGER' | 'SUPERVISOR' | 'INFORMATION';

export interface JwtPayload {
  sub: string;
  username: string;
  roles: UserRole[];
  iat?: number;
  exp?: number;
}

export interface AuthenticatedRequest extends Express.Request {
  user?: JwtPayload;
}

export interface SecurityServiceConfig {
  baseUrl: string;
  timeout?: number;
}

export interface TokenValidationResponse {
  valid: boolean;
  payload?: JwtPayload;
  error?: string;
}