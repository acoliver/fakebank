import type { Consumer } from '@domain-types/index';
import type { Account } from '@domain-types/index';
import type { CreditReport } from '@domain-types/index';
import type { RiskAssessment, ProductType, RiskLevel } from '@domain-types/index';

export function createMockConsumer(overrides?: Partial<Consumer>): Consumer {
  return {
    id: 'consumer-123',
    firstName: 'John',
    lastName: 'Doe',
    email: 'john.doe@example.com',
    phoneNumber: '+1234567890',
    ssn: '123-45-6789',
    dateOfBirth: '1990-01-01',
    address: {
      street: '123 Main St',
      city: 'Anytown',
      state: 'CA',
      zipCode: '12345',
      country: 'USA'
    },
    createdAt: new Date('2023-01-01'),
    updatedAt: new Date('2023-01-01'),
    ...overrides
  };
}

export function createMockAccount(overrides?: Partial<Account>): Account {
  return {
    id: 'account-123',
    consumerId: 'consumer-123',
    accountNumber: '1234567890',
    accountType: 'CHECKING',
    balance: 10000,
    status: 'ACTIVE',
    openedDate: new Date('2020-01-01'),
    lastTransactionDate: new Date(),
    overdraftCount: 0,
    missedPayments: 0,
    ...overrides
  };
}

export function createMockCreditReport(overrides?: Partial<CreditReport>): CreditReport {
  return {
    consumerId: 'consumer-123',
    creditScore: 750,
    reportDate: new Date(),
    creditBureau: 'EQUIFAX',
    accountsInGoodStanding: 10,
    accountsDelinquent: 0,
    totalDebt: 50000,
    creditUtilization: 0.3,
    bankruptcies: [],
    inquiries: [],
    collections: [],
    publicRecords: [],
    derogatoryCreditItems: [],
    ...overrides
  };
}

export function createMockRiskAssessment(overrides?: Partial<RiskAssessment>): RiskAssessment {
  return {
    id: 'assessment-123',
    consumerId: 'consumer-123',
    productType: 'CREDIT_CARD' as ProductType,
    riskScore: 2,
    riskLevel: 'LOW' as RiskLevel,
    factors: {
      creditScore: 750,
      creditScoreWeight: 0.6,
      bankRelationshipScore: 4,
      bankRelationshipWeight: 0.4,
      overrides: []
    },
    assessmentDate: new Date(),
    expiryDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days
    createdBy: 'system',
    ...overrides
  };
}

export function createMockToken(): string {
  return 'Bearer mock-jwt-token';
}

export function createMockPermissions(roles: string[] = ['INFORMATION']): string[] {
  return roles;
}