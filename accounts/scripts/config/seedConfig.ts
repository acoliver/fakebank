import { AccountType } from '../../src/types/account.types';

// Account distribution percentages
export const ACCOUNT_DISTRIBUTION = {
  basic: 0.20,      // 20% - New customers with 1-2 accounts
  standard: 0.40,   // 40% - Regular customers with 2-4 accounts  
  established: 0.30, // 30% - Long-term customers with 3-6 accounts
  premium: 0.10     // 10% - High-value customers with 4-8 accounts
};

// Customer segment definitions
export interface CustomerSegment {
  name: string;
  percentage: number;
  minAccounts: number;
  maxAccounts: number;
  accountTypes: AccountType[];
  avgMonthsActive: number;
}

export const CUSTOMER_SEGMENTS: CustomerSegment[] = [
  {
    name: 'basic',
    percentage: ACCOUNT_DISTRIBUTION.basic,
    minAccounts: 1,
    maxAccounts: 2,
    accountTypes: ['checking', 'savings', 'credit'],
    avgMonthsActive: 6
  },
  {
    name: 'standard',
    percentage: ACCOUNT_DISTRIBUTION.standard,
    minAccounts: 2,
    maxAccounts: 4,
    accountTypes: ['checking', 'savings', 'credit'],
    avgMonthsActive: 12
  },
  {
    name: 'established',
    percentage: ACCOUNT_DISTRIBUTION.established,
    minAccounts: 3,
    maxAccounts: 6,
    accountTypes: ['checking', 'savings', 'credit', 'ira', '401k'],
    avgMonthsActive: 18
  },
  {
    name: 'premium',
    percentage: ACCOUNT_DISTRIBUTION.premium,
    minAccounts: 4,
    maxAccounts: 8,
    accountTypes: ['checking', 'savings', 'credit', 'ira', '401k', 'mortgage'],
    avgMonthsActive: 24
  }
];

// Credit card issuers with their market share
export const CREDIT_CARD_ISSUERS = [
  { issuer: 'visa', weight: 0.40 },
  { issuer: 'mastercard', weight: 0.30 },
  { issuer: 'amex', weight: 0.20 },
  { issuer: 'discover', weight: 0.10 }
];

// Balance ranges by account type
export const BALANCE_RANGES = {
  checking: { min: 100, max: 25000 },
  savings: { min: 500, max: 100000 },
  credit: { min: -15000, max: -100 }, // Negative for credit cards
  ira: { min: 1000, max: 500000 },
  '401k': { min: 5000, max: 1000000 },
  mortgage: { min: -500000, max: -50000 } // Negative for loans
};

// Transaction patterns
export const TRANSACTION_PATTERNS = {
  checking: {
    monthlyTransactions: { min: 10, max: 50 },
    balanceVolatility: 0.20 // 20% monthly variance
  },
  savings: {
    monthlyTransactions: { min: 1, max: 5 },
    balanceVolatility: 0.05 // 5% monthly variance
  },
  credit: {
    monthlyTransactions: { min: 5, max: 30 },
    balanceVolatility: 0.30, // 30% monthly variance
    utilizationTarget: 0.30 // Target 30% credit utilization
  },
  ira: {
    monthlyTransactions: { min: 0, max: 2 },
    balanceVolatility: 0.08, // 8% monthly variance
    annualGrowthRate: 0.07 // 7% annual growth
  },
  '401k': {
    monthlyTransactions: { min: 1, max: 2 },
    balanceVolatility: 0.06, // 6% monthly variance
    annualGrowthRate: 0.08, // 8% annual growth
    monthlyContribution: { min: 500, max: 2300 }
  },
  mortgage: {
    monthlyTransactions: { min: 1, max: 1 },
    balanceVolatility: 0.001, // Very low variance
    monthlyPayment: 0.005 // 0.5% of loan amount
  }
};

// Fee structures
export const FEES = {
  checking: {
    monthlyFee: { probability: 0.30, min: 5, max: 25 },
    overdraftFee: { probability: 0.05, amount: 35 }
  },
  savings: {
    monthlyFee: { probability: 0.20, min: 3, max: 15 },
    minimumBalanceFee: { probability: 0.10, amount: 10 }
  },
  credit: {
    annualFee: { probability: 0.40, min: 0, max: 550 },
    latePaymentFee: { probability: 0.10, amount: 39 },
    interestRate: { min: 0.1299, max: 0.2999 } // 12.99% - 29.99% APR
  }
};

// Common property addresses for mortgages
export const PROPERTY_ADDRESSES = [
  '123 Main St, New York, NY 10001',
  '456 Oak Ave, Los Angeles, CA 90001',
  '789 Pine Rd, Chicago, IL 60601',
  '321 Elm St, Houston, TX 77001',
  '654 Maple Dr, Phoenix, AZ 85001',
  '987 Cedar Ln, Philadelphia, PA 19101',
  '147 Birch Way, San Antonio, TX 78201',
  '258 Spruce Ct, San Diego, CA 92101',
  '369 Willow Pl, Dallas, TX 75201',
  '741 Ash Blvd, San Jose, CA 95101'
];

// Employer names for 401k accounts
export const EMPLOYERS = [
  'Tech Innovations Inc',
  'Global Finance Corp',
  'Healthcare Partners LLC',
  'Retail Solutions Group',
  'Manufacturing United',
  'Education Systems Inc',
  'Energy Resources Ltd',
  'Media Communications Co',
  'Transportation Services LLC',
  'Hospitality International'
];

// CLI defaults
export const CLI_DEFAULTS = {
  limit: 100,
  months: 12,
  dryRun: false,
  clean: false
};

// Snapshot generation settings
export const SNAPSHOT_SETTINGS = {
  statementDay: 15, // Generate statements on the 15th of each month
  maxSnapshotsPerAccount: 24, // Maximum 24 months of history
  batchSize: 100 // Process accounts in batches
};