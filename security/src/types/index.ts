export type UserRole = 'CUSTOMER_SERVICE' | 'BRANCH_MANAGER' | 'SUPERVISOR' | 'INFORMATION';

export interface TokenPayload {
  userId: string;
  username: string;
  role: UserRole;
  iat: number;
  exp: number;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: UserInfo;
}

export interface UserInfo {
  id: string;
  username: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt?: string;
}

export interface CreateUserRequest {
  username: string;
  password: string;
  role: UserRole;
}

export interface UpdateUserRequest {
  username?: string;
  password?: string;
  role?: UserRole;
  isActive?: boolean;
}

export interface TokenVerificationRequest {
  token: string;
}

export interface TokenVerificationResponse {
  valid: boolean;
  user?: UserInfo;
  error?: string;
}

export interface HealthResponse {
  status: 'healthy' | 'unhealthy';
  service: string;
  timestamp: string;
}