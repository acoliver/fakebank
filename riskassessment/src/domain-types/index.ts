export type ProductType = 'CREDIT_CARD' | 'PERSONAL_LOAN' | 'MORTGAGE' | 'AUTO_LOAN';

export type RiskLevel = 'VERY_LOW' | 'LOW' | 'MEDIUM' | 'HIGH' | 'VERY_HIGH';

export interface Consumer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  ssn: string;
  dateOfBirth: string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface Account {
  id: string;
  consumerId: string;
  accountNumber: string;
  accountType: 'CHECKING' | 'SAVINGS' | 'MONEY_MARKET' | 'CD';
  balance: number;
  status: 'ACTIVE' | 'CLOSED' | 'FROZEN';
  openedDate: Date;
  lastTransactionDate: Date;
  overdraftCount: number;
  missedPayments: number;
}

export interface CreditReport {
  consumerId: string;
  creditScore: number;
  reportDate: Date;
  creditBureau: 'EQUIFAX' | 'EXPERIAN' | 'TRANSUNION';
  accountsInGoodStanding: number;
  accountsDelinquent: number;
  totalDebt: number;
  creditUtilization: number;
  bankruptcies?: Array<{
    filingDate: Date;
    type: string;
    status: string;
    creditors?: string[];
  }>;
  inquiries?: Array<{
    date: Date;
    type: 'SOFT' | 'HARD';
    creditor: string;
  }>;
  collections?: Array<{
    amount: number;
    creditor: string;
    status: string;
  }>;
  publicRecords?: Array<{
    type: string;
    date: Date;
    amount?: number;
  }>;
  derogatoryCreditItems?: Array<{
    type: string;
    date: Date;
    severity: string;
  }>;
}

export interface RiskAssessment {
  id: string;
  consumerId: string;
  productType: ProductType;
  riskScore: number;
  riskLevel: RiskLevel;
  factors: {
    creditScore: number;
    creditScoreWeight: number;
    bankRelationshipScore: number;
    bankRelationshipWeight: number;
    overrides: string[];
  };
  assessmentDate: Date;
  expiryDate: Date;
  createdBy: string;
  createdAt?: Date;
  updatedAt?: Date;
}