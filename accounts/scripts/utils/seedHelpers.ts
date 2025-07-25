import { faker } from '@faker-js/faker';
import { 
  AccountType, 
  AccountStatus,
  CreditAccountMetadata,
  DepositAccountMetadata,
  InvestmentAccountMetadata,
  MortgageAccountMetadata,
  AccountMetadata
} from '../../src/types/account.types';
import { 
  generateAccountNumber,
  generateCreditCardNumber 
} from '../../src/utils/accountNumberGenerator';
import {
  CREDIT_CARD_ISSUERS,
  BALANCE_RANGES,
  TRANSACTION_PATTERNS,
  FEES,
  PROPERTY_ADDRESSES,
  EMPLOYERS,
  CustomerSegment
} from '../config/seedConfig';

// Set faker seed for reproducible data
faker.seed(12345);

export interface GeneratedAccount {
  consumerId: string;
  accountNumber: string;
  accountType: AccountType;
  status: AccountStatus;
  openedDate: Date;
  closedDate?: Date;
  metadata: AccountMetadata;
}

export interface GeneratedSnapshot {
  accountId: string;
  statementDate: Date;
  statementBalance: number;
  paymentAmount?: number;
  interestCharged?: number;
  feesCharged?: number;
  accountStatus: AccountStatus;
}

// Select a random item based on weights
export function selectWeighted<T extends { weight: number }>(items: T[]): T {
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  let random = Math.random() * totalWeight;
  
  for (const item of items) {
    random -= item.weight;
    if (random <= 0) {
      return item;
    }
  }
  
  return items[items.length - 1];
}

// Generate a random date within a range
export function randomDate(start: Date, end: Date): Date {
  const startTime = start.getTime();
  const endTime = end.getTime();
  const randomTime = startTime + Math.random() * (endTime - startTime);
  return new Date(randomTime);
}

// Calculate account age in months
export function getAccountAgeInMonths(openedDate: Date, currentDate: Date = new Date()): number {
  const months = (currentDate.getFullYear() - openedDate.getFullYear()) * 12 +
                 (currentDate.getMonth() - openedDate.getMonth());
  return Math.max(0, months);
}

// Generate metadata for credit card accounts
export function generateCreditMetadata(): CreditAccountMetadata {
  const issuerData = selectWeighted(CREDIT_CARD_ISSUERS);
  const issuer = issuerData.issuer as 'visa' | 'mastercard' | 'amex' | 'discover';
  
  const hasAnnualFee = Math.random() < FEES.credit.annualFee.probability;
  const annualFee = hasAnnualFee ? 
    faker.number.int({ min: FEES.credit.annualFee.min, max: FEES.credit.annualFee.max }) : 
    0;
  
  const apr = faker.number.float({ 
    min: FEES.credit.interestRate.min, 
    max: FEES.credit.interestRate.max, 
    fractionDigits: 4 
  });
  
  const creditLimit = faker.number.int({ min: 1000, max: 50000 });
  const futureDate = faker.date.future({ years: 5 });
  const expiryDate = `${String(futureDate.getMonth() + 1).padStart(2, '0')}/${String(futureDate.getFullYear()).slice(-2)}`;
  const cvv = issuer === 'amex' ? 
    faker.string.numeric(4) : 
    faker.string.numeric(3);
  
  const rewardPrograms = [
    'Cash Back Rewards',
    'Travel Points',
    'Miles Rewards',
    'Points Plus',
    undefined
  ];
  
  return {
    issuer,
    creditLimit,
    apr,
    annualFee,
    rewardsProgram: faker.helpers.arrayElement(rewardPrograms),
    expiryDate,
    cvv
  };
}

// Generate metadata for deposit accounts (checking/savings)
export function generateDepositMetadata(accountType: 'checking' | 'savings'): DepositAccountMetadata {
  const feeConfig = accountType === 'checking' ? FEES.checking : FEES.savings;
  const hasMonthlyFee = Math.random() < feeConfig.monthlyFee.probability;
  const monthlyFee = hasMonthlyFee ? 
    faker.number.int({ min: feeConfig.monthlyFee.min, max: feeConfig.monthlyFee.max }) : 
    undefined;
  
  const minimumBalance = accountType === 'savings' ? 
    faker.helpers.arrayElement([100, 300, 500, 1000, 2500]) : 
    undefined;
  
  return {
    accountSubtype: accountType,
    overdraftProtection: accountType === 'checking' ? faker.datatype.boolean() : false,
    minimumBalance,
    monthlyFee
  };
}

// Generate metadata for investment accounts
export function generateInvestmentMetadata(accountType: 'ira' | '401k'): InvestmentAccountMetadata {
  const metadata: InvestmentAccountMetadata = {
    accountSubtype: accountType
  };
  
  if (accountType === '401k') {
    metadata.employer = faker.helpers.arrayElement(EMPLOYERS);
    metadata.matchPercentage = faker.helpers.arrayElement([3, 4, 5, 6]);
    metadata.vestingSchedule = faker.helpers.arrayElement([
      'Immediate',
      '2 year cliff',
      '3 year graded',
      '5 year graded'
    ]);
  }
  
  return metadata;
}

// Generate metadata for mortgage accounts
export function generateMortgageMetadata(): MortgageAccountMetadata {
  const loanAmount = faker.number.int({ 
    min: 100000, 
    max: 1000000, 
    multipleOf: 5000 
  });
  
  const interestRate = faker.number.float({ 
    min: 3.0, 
    max: 7.5, 
    fractionDigits: 3 
  });
  
  const termMonths = faker.helpers.arrayElement([180, 360]); // 15 or 30 years
  
  const escrowBalance = faker.datatype.boolean() ? 
    faker.number.int({ min: 1000, max: 5000 }) : 
    undefined;
  
  return {
    propertyAddress: faker.helpers.arrayElement(PROPERTY_ADDRESSES),
    loanAmount,
    interestRate,
    termMonths,
    escrowBalance
  };
}

// Generate appropriate metadata based on account type
export function generateAccountMetadata(accountType: AccountType): AccountMetadata {
  switch (accountType) {
    case 'credit':
      return generateCreditMetadata();
    case 'checking':
      return generateDepositMetadata('checking');
    case 'savings':
      return generateDepositMetadata('savings');
    case 'ira':
      return generateInvestmentMetadata('ira');
    case '401k':
      return generateInvestmentMetadata('401k');
    case 'mortgage':
      return generateMortgageMetadata();
    default:
      throw new Error(`Unknown account type: ${accountType}`);
  }
}

// Generate a realistic opened date based on customer segment
export function generateOpenedDate(segment: CustomerSegment, baseDate: Date = new Date()): Date {
  const monthsAgo = faker.number.int({ 
    min: Math.max(1, segment.avgMonthsActive - 6), 
    max: segment.avgMonthsActive + 6 
  });
  
  const openedDate = new Date(baseDate);
  openedDate.setMonth(openedDate.getMonth() - monthsAgo);
  openedDate.setDate(faker.number.int({ min: 1, max: 28 }));
  openedDate.setHours(faker.number.int({ min: 9, max: 17 }), faker.number.int({ min: 0, max: 59 }), 0, 0);
  
  return openedDate;
}

// Generate account status based on age and random factors
export function generateAccountStatus(openedDate: Date): { status: AccountStatus; closedDate?: Date } {
  const ageInMonths = getAccountAgeInMonths(openedDate);
  
  // Newer accounts less likely to be closed
  const closureProbability = Math.min(0.15, ageInMonths * 0.005);
  
  if (Math.random() < closureProbability) {
    // Account was closed
    const monthsActive = faker.number.int({ min: 3, max: ageInMonths });
    const closedDate = new Date(openedDate);
    closedDate.setMonth(closedDate.getMonth() + monthsActive);
    closedDate.setDate(faker.number.int({ min: 1, max: 28 }));
    
    return { status: 'closed', closedDate };
  }
  
  // Small chance of suspension
  if (Math.random() < 0.02) {
    return { status: 'suspended' };
  }
  
  return { status: 'active' };
}

// Generate initial balance for an account
export function generateInitialBalance(accountType: AccountType): number {
  const range = BALANCE_RANGES[accountType];
  const balance = faker.number.float({ 
    min: range.min, 
    max: range.max, 
    fractionDigits: 2 
  });
  
  // Round to nearest cent
  return Math.round(balance * 100) / 100;
}

// Generate a monthly snapshot with realistic changes
export function generateMonthlySnapshot(
  accountType: AccountType,
  previousBalance: number,
  metadata: AccountMetadata,
  statementDate: Date,
  accountStatus: AccountStatus
): GeneratedSnapshot {
  const pattern = TRANSACTION_PATTERNS[accountType];
  let newBalance = previousBalance;
  let paymentAmount: number | undefined;
  let interestCharged: number | undefined;
  let feesCharged: number | undefined;
  
  // Apply monthly changes based on account type
  switch (accountType) {
    case 'checking':
    case 'savings':
      // Apply balance volatility
      const depositChange = previousBalance * pattern.balanceVolatility;
      const change = faker.number.float({ 
        min: -depositChange, 
        max: depositChange, 
        fractionDigits: 2 
      });
      newBalance = Math.max(0, previousBalance + change);
      
      // Apply fees
      const depositMetadata = metadata as DepositAccountMetadata;
      if (depositMetadata.monthlyFee && Math.random() < 0.8) {
        feesCharged = depositMetadata.monthlyFee;
        newBalance -= feesCharged;
      }
      break;
      
    case 'credit':
      const creditMetadata = metadata as CreditAccountMetadata;
      const creditLimit = creditMetadata.creditLimit;
      
      // Calculate utilization and charges
      const currentUtilization = Math.abs(previousBalance) / creditLimit;
      const targetUtilization = pattern.utilizationTarget;
      
      // Adjust balance toward target utilization
      const utilizationDiff = targetUtilization - currentUtilization;
      const adjustment = creditLimit * utilizationDiff * 0.3; // 30% adjustment per month
      
      newBalance = previousBalance - adjustment;
      
      // Add random charges
      const monthlyCharges = faker.number.float({ 
        min: 100, 
        max: creditLimit * 0.2, 
        fractionDigits: 2 
      });
      newBalance -= monthlyCharges;
      
      // Apply payment (usually pays off some balance)
      if (Math.random() < 0.9) { // 90% chance of payment
        const minimumPayment = Math.abs(newBalance) * 0.02; // 2% minimum
        const typicalPayment = Math.abs(newBalance) * faker.number.float({ min: 0.1, max: 0.5 });
        paymentAmount = Math.max(minimumPayment, typicalPayment);
        newBalance += paymentAmount;
      }
      
      // Apply interest
      if (previousBalance < 0) {
        interestCharged = Math.abs(previousBalance) * (creditMetadata.apr / 12);
        newBalance -= interestCharged;
      }
      
      // Apply late fee occasionally
      if (Math.random() < FEES.credit.latePaymentFee.probability) {
        feesCharged = FEES.credit.latePaymentFee.amount;
        newBalance -= feesCharged;
      }
      
      // Ensure balance doesn't exceed credit limit
      newBalance = Math.max(-creditLimit, newBalance);
      break;
      
    case 'ira':
    case '401k':
      // Apply growth
      const monthlyGrowth = pattern.annualGrowthRate / 12;
      const growth = previousBalance * monthlyGrowth;
      newBalance = previousBalance + growth;
      
      // Add contributions for 401k
      if (accountType === '401k' && pattern.monthlyContribution) {
        const contribution = faker.number.float({ 
          min: pattern.monthlyContribution.min, 
          max: pattern.monthlyContribution.max, 
          fractionDigits: 2 
        });
        newBalance += contribution;
      }
      
      // Occasional withdrawals for IRA (if old enough)
      if (accountType === 'ira' && Math.random() < 0.05) {
        const withdrawal = previousBalance * 0.04 / 12; // 4% annual withdrawal rate
        newBalance -= withdrawal;
      }
      break;
      
    case 'mortgage':
      const mortgageMetadata = metadata as MortgageAccountMetadata;
      const monthlyPaymentRate = pattern.monthlyPayment || 0.005;
      
      // Calculate payment (principal + interest)
      const principalPayment = Math.abs(previousBalance) * monthlyPaymentRate;
      const interestPayment = Math.abs(previousBalance) * (mortgageMetadata.interestRate / 12);
      paymentAmount = principalPayment + interestPayment;
      interestCharged = interestPayment;
      
      // Apply payment (reduces negative balance)
      newBalance = previousBalance + principalPayment;
      
      // Ensure balance doesn't go positive
      newBalance = Math.min(0, newBalance);
      break;
  }
  
  // Round all monetary values to 2 decimal places
  newBalance = Math.round(newBalance * 100) / 100;
  if (paymentAmount) paymentAmount = Math.round(paymentAmount * 100) / 100;
  if (interestCharged) interestCharged = Math.round(interestCharged * 100) / 100;
  if (feesCharged) feesCharged = Math.round(feesCharged * 100) / 100;
  
  return {
    accountId: '', // Will be set by caller
    statementDate,
    statementBalance: newBalance,
    paymentAmount,
    interestCharged,
    feesCharged,
    accountStatus
  };
}

// Generate account history (snapshots) for a given period
export function generateAccountHistory(
  account: GeneratedAccount,
  months: number,
  statementDay: number = 15
): GeneratedSnapshot[] {
  const snapshots: GeneratedSnapshot[] = [];
  const currentDate = new Date();
  const startDate = new Date(account.openedDate);
  
  // Start from the first statement date after account opening
  startDate.setDate(statementDay);
  if (startDate < account.openedDate) {
    startDate.setMonth(startDate.getMonth() + 1);
  }
  
  // Don't generate snapshots beyond current date or requested months
  const maxDate = new Date();
  maxDate.setMonth(maxDate.getMonth() - months);
  const effectiveStartDate = startDate > maxDate ? startDate : maxDate;
  
  // Generate initial balance
  let currentBalance = generateInitialBalance(account.accountType);
  let currentStatus = account.status;
  
  // Generate monthly snapshots
  const snapshotDate = new Date(effectiveStartDate);
  while (snapshotDate <= currentDate && (!account.closedDate || snapshotDate <= account.closedDate)) {
    // Check if account should be closed at this date
    if (account.closedDate && snapshotDate >= account.closedDate) {
      currentStatus = 'closed';
    }
    
    const snapshot = generateMonthlySnapshot(
      account.accountType,
      currentBalance,
      account.metadata,
      new Date(snapshotDate),
      currentStatus
    );
    
    snapshots.push(snapshot);
    currentBalance = snapshot.statementBalance;
    
    // Move to next month
    snapshotDate.setMonth(snapshotDate.getMonth() + 1);
  }
  
  return snapshots;
}

// Select account types for a customer based on their segment
export function selectAccountTypes(segment: CustomerSegment): AccountType[] {
  const numAccounts = faker.number.int({ 
    min: segment.minAccounts, 
    max: segment.maxAccounts 
  });
  
  const selectedTypes: AccountType[] = [];
  const availableTypes = [...segment.accountTypes];
  
  // Everyone should have at least a checking account
  if (availableTypes.includes('checking')) {
    selectedTypes.push('checking');
    availableTypes.splice(availableTypes.indexOf('checking'), 1);
  }
  
  // Add remaining accounts
  while (selectedTypes.length < numAccounts && availableTypes.length > 0) {
    const index = faker.number.int({ min: 0, max: availableTypes.length - 1 });
    selectedTypes.push(availableTypes[index]);
    availableTypes.splice(index, 1);
  }
  
  return selectedTypes;
}

// Generate progress bar string
export function generateProgressBar(current: number, total: number, width: number = 40): string {
  const percentage = current / total;
  const filled = Math.round(width * percentage);
  const empty = width - filled;
  
  const bar = '█'.repeat(filled) + '░'.repeat(empty);
  const percentageStr = `${(percentage * 100).toFixed(1)}%`;
  
  return `[${bar}] ${percentageStr} (${current}/${total})`;
}

// Format number with commas
export function formatNumber(num: number): string {
  return num.toLocaleString('en-US');
}

// Calculate summary statistics for generated data
export interface SeedSummary {
  totalConsumers: number;
  totalAccounts: number;
  totalSnapshots: number;
  accountsByType: Record<AccountType, number>;
  accountsByStatus: Record<AccountStatus, number>;
  averageAccountsPerConsumer: number;
  averageSnapshotsPerAccount: number;
}

export function calculateSummary(
  accounts: GeneratedAccount[],
  snapshots: GeneratedSnapshot[]
): SeedSummary {
  const uniqueConsumers = new Set(accounts.map(a => a.consumerId));
  
  const accountsByType = accounts.reduce((acc, account) => {
    acc[account.accountType] = (acc[account.accountType] || 0) + 1;
    return acc;
  }, {} as Record<AccountType, number>);
  
  const accountsByStatus = accounts.reduce((acc, account) => {
    acc[account.status] = (acc[account.status] || 0) + 1;
    return acc;
  }, {} as Record<AccountStatus, number>);
  
  return {
    totalConsumers: uniqueConsumers.size,
    totalAccounts: accounts.length,
    totalSnapshots: snapshots.length,
    accountsByType,
    accountsByStatus,
    averageAccountsPerConsumer: accounts.length / uniqueConsumers.size,
    averageSnapshotsPerAccount: snapshots.length / accounts.length
  };
}