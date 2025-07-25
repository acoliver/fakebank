import { AccountSnapshot, AccountStatus } from '@app-types/account.types';

export const mockSnapshots: Partial<AccountSnapshot>[] = [
  {
    id: '660e8400-e29b-41d4-a716-446655440001',
    accountId: '550e8400-e29b-41d4-a716-446655440001',
    statementDate: new Date('2024-01-15'),
    statementBalance: 2500.00,
    paymentAmount: 100.00,
    interestCharged: 35.25,
    feesCharged: 0,
    accountStatus: 'active' as AccountStatus,
    createdAt: new Date('2024-01-15'),
  },
  {
    id: '660e8400-e29b-41d4-a716-446655440002',
    accountId: '550e8400-e29b-41d4-a716-446655440001',
    statementDate: new Date('2024-02-15'),
    statementBalance: 2435.25,
    paymentAmount: 100.00,
    interestCharged: 34.50,
    feesCharged: 0,
    accountStatus: 'active' as AccountStatus,
    createdAt: new Date('2024-02-15'),
  },
  {
    id: '660e8400-e29b-41d4-a716-446655440003',
    accountId: '550e8400-e29b-41d4-a716-446655440001',
    statementDate: new Date('2024-03-15'),
    statementBalance: 2369.75,
    paymentAmount: 100.00,
    interestCharged: 33.75,
    feesCharged: 0,
    accountStatus: 'active' as AccountStatus,
    createdAt: new Date('2024-03-15'),
  },
  {
    id: '660e8400-e29b-41d4-a716-446655440004',
    accountId: '550e8400-e29b-41d4-a716-446655440002',
    statementDate: new Date('2024-01-15'),
    statementBalance: 5234.56,
    paymentAmount: undefined,
    interestCharged: undefined,
    feesCharged: 10.00,
    accountStatus: 'active' as AccountStatus,
    createdAt: new Date('2024-01-15'),
  },
  {
    id: '660e8400-e29b-41d4-a716-446655440005',
    accountId: '550e8400-e29b-41d4-a716-446655440002',
    statementDate: new Date('2024-02-15'),
    statementBalance: 4123.45,
    paymentAmount: undefined,
    interestCharged: undefined,
    feesCharged: 10.00,
    accountStatus: 'active' as AccountStatus,
    createdAt: new Date('2024-02-15'),
  },
  {
    id: '660e8400-e29b-41d4-a716-446655440006',
    accountId: '550e8400-e29b-41d4-a716-446655440005',
    statementDate: new Date('2024-01-15'),
    statementBalance: 348500.00,
    paymentAmount: 2100.00,
    interestCharged: 1093.75,
    feesCharged: 0,
    accountStatus: 'active' as AccountStatus,
    createdAt: new Date('2024-01-15'),
  },
];

export function createMockSnapshot(overrides: Partial<AccountSnapshot> = {}): AccountSnapshot {
  const base = mockSnapshots[0] as AccountSnapshot;
  return {
    ...base,
    id: `660e8400-e29b-41d4-a716-${Date.now()}`,
    ...overrides,
  };
}

export function generateMonthlySnapshots(
  accountId: string,
  startDate: Date,
  months: number,
  baseBalance: number = 1000
): AccountSnapshot[] {
  const snapshots: AccountSnapshot[] = [];
  let currentDate = new Date(startDate);
  let balance = baseBalance;

  for (let i = 0; i < months; i++) {
    const statementDate = new Date(currentDate);
    statementDate.setDate(15);
    
    const snapshot: AccountSnapshot = {
      id: `660e8400-e29b-41d4-a716-${Date.now()}-${i}`,
      accountId,
      statementDate,
      statementBalance: balance,
      paymentAmount: 100.00,
      interestCharged: balance * 0.01499,
      feesCharged: 0,
      accountStatus: 'active',
      createdAt: statementDate,
    };
    
    snapshots.push(snapshot);
    balance = balance - 100 + (balance * 0.01499);
    currentDate.setMonth(currentDate.getMonth() + 1);
  }

  return snapshots;
}