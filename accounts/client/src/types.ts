// Account types and enums
export type AccountType = 'credit' | 'checking' | 'savings' | 'ira' | '401k' | 'mortgage';
export type AccountStatus = 'active' | 'suspended' | 'closed';

// Base and specific metadata interfaces
export interface BaseAccountMetadata {
  [key: string]: unknown;
}

export interface CreditAccountMetadata extends BaseAccountMetadata {
  issuer: 'visa' | 'mastercard' | 'amex' | 'discover';
  creditLimit: number;
  apr: number;
  annualFee: number;
  rewardsProgram?: string;
  expiryDate: string; // MM/YY
  cvv: string; // 3-4 digits
}

export interface DepositAccountMetadata extends BaseAccountMetadata {
  accountSubtype: 'checking' | 'savings';
  overdraftProtection: boolean;
  minimumBalance?: number;
  monthlyFee?: number;
}

export interface InvestmentAccountMetadata extends BaseAccountMetadata {
  accountSubtype: 'ira' | '401k';
  employer?: string;
  vestingSchedule?: string;
  matchPercentage?: number;
}

export interface MortgageAccountMetadata extends BaseAccountMetadata {
  propertyAddress: string;
  loanAmount: number;
  interestRate: number;
  termMonths: number;
  escrowBalance?: number;
}

export type AccountMetadata = 
  | CreditAccountMetadata 
  | DepositAccountMetadata 
  | InvestmentAccountMetadata 
  | MortgageAccountMetadata;

// Main account interface
export interface Account {
  id: string;
  consumerId: string;
  accountNumber: string;
  accountType: AccountType;
  status: AccountStatus;
  openedDate: Date | string;
  closedDate?: Date | string;
  metadata: AccountMetadata;
  createdAt: Date | string;
  updatedAt: Date | string;
}

// Account snapshot interface
export interface AccountSnapshot {
  id: string;
  accountId: string;
  statementDate: Date | string;
  statementBalance: number;
  paymentAmount?: number;
  interestCharged?: number;
  feesCharged?: number;
  accountStatus: AccountStatus;
  createdAt: Date | string;
}

// DTOs and request interfaces
export interface CreateAccountDto {
  consumerId: string;
  accountType: AccountType;
  metadata: AccountMetadata;
}

export interface UpdateAccountDto {
  status?: AccountStatus;
  metadata?: Partial<AccountMetadata>;
}

export interface AccountSearchParams {
  consumerId?: string;
  accountNumber?: string;
  accountType?: AccountType;
  status?: AccountStatus;
  consumerName?: string;
  includeClosed?: boolean;
}

export interface AccountHistoryParams {
  startDate?: string;
  endDate?: string;
  limit?: number;
}

// Response interfaces
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Client configuration
export interface AccountsClientConfig {
  baseUrl: string;
  token?: string;
  timeout?: number;
  headers?: Record<string, string>;
}

// Error response interface
export interface ErrorResponse {
  error: string;
  message: string;
  statusCode: number;
  details?: unknown;
}