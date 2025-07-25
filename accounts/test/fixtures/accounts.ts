import { Account, AccountType, AccountStatus, CreditAccountMetadata, DepositAccountMetadata, InvestmentAccountMetadata, MortgageAccountMetadata } from '@app-types/account.types';

export const creditAccountMetadata: CreditAccountMetadata = {
  issuer: 'visa',
  creditLimit: 5000,
  apr: 18.99,
  annualFee: 0,
  rewardsProgram: 'Cash Back',
  expiryDate: '12/28',
  cvv: '123',
};

export const checkingAccountMetadata: DepositAccountMetadata = {
  accountSubtype: 'checking',
  overdraftProtection: true,
  minimumBalance: 100,
  monthlyFee: 10,
};

export const savingsAccountMetadata: DepositAccountMetadata = {
  accountSubtype: 'savings',
  overdraftProtection: false,
  minimumBalance: 500,
  monthlyFee: 0,
};

export const iraAccountMetadata: InvestmentAccountMetadata = {
  accountSubtype: 'ira',
  vestingSchedule: 'immediate',
};

export const mortgageAccountMetadata: MortgageAccountMetadata = {
  propertyAddress: '123 Main St, Anytown, USA 12345',
  loanAmount: 350000,
  interestRate: 3.75,
  termMonths: 360,
  escrowBalance: 5000,
};

export const mockAccounts: Partial<Account>[] = [
  {
    id: '550e8400-e29b-41d4-a716-446655440001',
    consumerId: 'C-123-456-789',
    accountNumber: '4532015112830366',
    accountType: 'credit' as AccountType,
    status: 'active' as AccountStatus,
    openedDate: new Date('2023-01-15'),
    metadata: creditAccountMetadata,
    createdAt: new Date('2023-01-15'),
    updatedAt: new Date('2023-01-15'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440002',
    consumerId: 'C-123-456-789',
    accountNumber: '1234567890',
    accountType: 'checking' as AccountType,
    status: 'active' as AccountStatus,
    openedDate: new Date('2022-06-01'),
    metadata: checkingAccountMetadata,
    createdAt: new Date('2022-06-01'),
    updatedAt: new Date('2022-06-01'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440003',
    consumerId: 'C-123-456-789',
    accountNumber: '0987654321',
    accountType: 'savings' as AccountType,
    status: 'active' as AccountStatus,
    openedDate: new Date('2022-06-01'),
    metadata: savingsAccountMetadata,
    createdAt: new Date('2022-06-01'),
    updatedAt: new Date('2022-06-01'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440004',
    consumerId: 'C-987-654-321',
    accountNumber: 'IRA-123456',
    accountType: 'ira' as AccountType,
    status: 'active' as AccountStatus,
    openedDate: new Date('2020-03-15'),
    metadata: iraAccountMetadata,
    createdAt: new Date('2020-03-15'),
    updatedAt: new Date('2020-03-15'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440005',
    consumerId: 'C-987-654-321',
    accountNumber: 'MTG-789012',
    accountType: 'mortgage' as AccountType,
    status: 'active' as AccountStatus,
    openedDate: new Date('2021-08-01'),
    metadata: mortgageAccountMetadata,
    createdAt: new Date('2021-08-01'),
    updatedAt: new Date('2021-08-01'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440006',
    consumerId: 'C-555-555-555',
    accountNumber: '5432109876',
    accountType: 'checking' as AccountType,
    status: 'closed' as AccountStatus,
    openedDate: new Date('2019-01-01'),
    closedDate: new Date('2023-12-31'),
    metadata: checkingAccountMetadata,
    createdAt: new Date('2019-01-01'),
    updatedAt: new Date('2023-12-31'),
  },
];

export function createMockAccount(overrides: Partial<Account> = {}): Account {
  const base = mockAccounts[0] as Account;
  return {
    ...base,
    id: `550e8400-e29b-41d4-a716-${Date.now()}`,
    ...overrides,
  };
}