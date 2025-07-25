export type UserRole = 'CUSTOMER_SERVICE' | 'BRANCH_MANAGER' | 'SUPERVISOR' | 'INFORMATION';

export interface UserInfo {
  id: string;
  username: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt?: string;
}

export interface LoginResponse {
  token: string;
  user: UserInfo;
}

export interface TokenVerificationResponse {
  valid: boolean;
  user?: UserInfo;
  error?: string;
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