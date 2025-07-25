export type AccountType = 'credit' | 'checking' | 'savings' | 'ira' | '401k' | 'mortgage';
export type AccountStatus = 'active' | 'suspended' | 'closed';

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

export interface Account {
  id: string;
  consumerId: string;
  accountNumber: string;
  accountType: AccountType;
  status: AccountStatus;
  openedDate: Date;
  closedDate?: Date;
  metadata: AccountMetadata;
  createdAt: Date;
  updatedAt: Date;
}

export interface AccountSnapshot {
  id: string;
  accountId: string;
  statementDate: Date;
  statementBalance: number;
  paymentAmount?: number;
  interestCharged?: number;
  feesCharged?: number;
  accountStatus: AccountStatus;
  createdAt: Date;
}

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