/**
 * Shared type definitions for FakeBank Customer Service Portal
 */

// ============= Security Service Types =============

export interface User {
  id: string;
  username: string;
  email: string;
  roles: Role[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Role {
  id: string;
  name: UserRole;
  permissions: string[];
}

export type UserRole = 'CUSTOMER_SERVICE' | 'BRANCH_MANAGER' | 'SUPERVISOR' | 'INFORMATION';

export interface AuthToken {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: 'Bearer';
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  token: AuthToken;
}

// ============= Accounts Service Types =============

export interface Account {
  id: string;
  accountNumber: string;
  accountType: AccountType;
  type?: AccountType; // alias for accountType
  balance: number;
  availableBalance: number;
  currency: string;
  status: AccountStatus;
  openedDate: Date;
  createdAt?: Date; // alias for openedDate
  lastActivityDate: Date;
  customerId: string;
  consumerId?: string; // alias for customerId
}

export type AccountType = 'CHECKING' | 'SAVINGS' | 'CREDIT_CARD' | 'LOAN' | 'MORTGAGE';
export type AccountStatus = 'ACTIVE' | 'CLOSED' | 'FROZEN' | 'OVERDRAWN' | 'DELINQUENT' | 'DEFAULTED';

export interface Transaction {
  id: string;
  accountId: string;
  amount: number;
  type: TransactionType;
  description: string;
  category: string;
  date: Date;
  balance: number;
}

export type TransactionType = 'DEBIT' | 'CREDIT';

export interface AccountSearchRequest {
  accountNumber?: string;
  customerId?: string;
  consumerId?: string; // alias for customerId
  type?: AccountType;
  status?: AccountStatus;
}

// ============= Consumer Service Types =============

export interface Consumer {
  id: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  dateOfBirth: Date;
  ssn: string; // masked
  email: string;
  phone: string;
  address: Address;
  employmentStatus: EmploymentStatus;
  annualIncome: number;
  createdAt: Date;
  updatedAt: Date;
}

export type EmploymentStatus = 'EMPLOYED' | 'SELF_EMPLOYED' | 'UNEMPLOYED' | 'RETIRED';

export interface Address {
  street1: string;
  street2?: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export interface ConsumerSearchRequest {
  customerId?: string;
  id?: string; // alias for customerId
  name?: string;
  email?: string;
  phone?: string;
}

// ============= Credit Rating Service Types =============

export interface CreditRating {
  id: string;
  consumerId: string;
  score: number;
  rating: CreditRatingLevel;
  reportDate: Date;
  bureau: CreditBureau;
  factors: CreditFactor[];
}

export type CreditRatingLevel = 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';
export type CreditBureau = 'EQUIFAX' | 'EXPERIAN' | 'TRANSUNION';

export interface CreditFactor {
  code: string;
  description: string;
  impact: FactorImpact;
  weight: number;
}

export type FactorImpact = 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';

export interface CreditHistory {
  consumerId: string;
  ratings: CreditRating[];
}

// ============= Risk Assessment Service Types =============

export interface RiskAssessment {
  id: string;
  applicationId: string;
  consumerId: string;
  productType?: ProductType;
  requestedAmount?: number;
  riskScore?: number;
  riskLevel: RiskLevel;
  recommendation: RiskRecommendation;
  factors: RiskFactor[];
  requiredDocuments?: string[];
  assessmentDate?: Date;
  assessedAt?: Date;
  assessedBy?: string;
}

export type ProductType = 'PERSONAL_LOAN' | 'MORTGAGE' | 'AUTO_LOAN' | 'CREDIT_CARD';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'VERY_HIGH';
export type RiskRecommendation = 'APPROVE' | 'DECLINE' | 'MANUAL_REVIEW' | 'REVIEW';

export interface RiskFactor {
  category: string;
  description: string;
  score?: number;
  impact?: number;
  weight?: number;
}

export interface CreditApplication {
  id: string;
  consumerId: string;
  productType: ProductType;
  requestedAmount: number;
  purpose: string;
  term?: number; // months
  status: ApplicationStatus;
  submittedDate?: Date;
  createdAt?: Date;
  updatedAt?: Date;
  decidedDate?: Date;
  withdrawnAt?: Date;
  withdrawalReason?: string;
  metadata?: Record<string, unknown>;
}

export type ApplicationStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'DECLINED' | 'WITHDRAWN' | 'REVIEW' | 'EXPIRED';

// ============= Frontend-Specific Types =============

export interface AuditLog {
  id: string;
  userId: string;
  username?: string;
  action: string;
  resource: string;
  resourceId?: string;
  details: Record<string, unknown>;
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
}

export interface CustomerProfile {
  consumer: Consumer;
  accounts: Account[];
  creditRating?: CreditRating; // current rating
  creditRatings: CreditRating[];
  recentTransactions: Transaction[];
  applications: CreditApplication[];
}

export interface DashboardMetrics {
  totalCustomers: number;
  activeApplications: number;
  todayLogins: number;
  approvalRate: number;
  averageRiskScore: number;
}

export interface SearchFilters {
  query?: string;
  type?: 'customer' | 'account' | 'application' | 'name' | 'email' | 'phone' | 'id' | 'creditcard';
  dateFrom?: Date;
  dateTo?: Date;
  status?: string;
}

export interface PaginationParams {
  page: number;
  limit: number;
  pageSize?: number; // alias for limit
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  pageSize?: number; // alias for limit
  totalPages: number;
}