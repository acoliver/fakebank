// Main client export
export { AccountsClient } from './AccountsClient';

// Type exports
export type {
  // Account types
  AccountType,
  AccountStatus,
  Account,
  AccountSnapshot,
  
  // Metadata types
  BaseAccountMetadata,
  CreditAccountMetadata,
  DepositAccountMetadata,
  InvestmentAccountMetadata,
  MortgageAccountMetadata,
  AccountMetadata,
  
  // DTO types
  CreateAccountDto,
  UpdateAccountDto,
  AccountSearchParams,
  AccountHistoryParams,
  
  // Response types
  PaginatedResponse,
  ErrorResponse,
  
  // Configuration
  AccountsClientConfig,
} from './types';

// Error exports
export {
  AccountsClientError,
  ValidationError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
  ServiceUnavailableError,
  NetworkError,
  TimeoutError,
} from './errors';