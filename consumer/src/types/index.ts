export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  ssn: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface CreateCustomerDto {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  ssn: string;
}

export interface UpdateCustomerDto {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  ssn?: string;
}

export interface CustomerSearchDto {
  ssn?: string;
  email?: string;
  lastName?: string;
  state?: string;
  limit?: number;
  offset?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface AuthToken {
  token: string;
  expiresAt: Date;
}

export interface UserRole {
  role: 'INFORMATION' | 'CUSTOMER_SERVICE' | 'BRANCH_MANAGER' | 'SUPERVISOR';
}

export interface AuthRequest extends Request {
  user?: {
    id: string;
    username: string;
    role: UserRole['role'];
  };
}