export interface ConsumerInfo {
  ssn: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  dateOfBirth: Date;
  currentAddress: Address;
  previousAddresses?: Address[];
  phoneNumber?: string;
  email?: string;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  moveInDate?: Date;
}

export interface Employment {
  employer: string;
  position: string;
  startDate: Date;
  endDate?: Date;
  annualIncome?: number;
}

export interface CreditReport {
  consumer: ConsumerInfo;
  creditScore: number;
  currentAccounts: Account[];
  closedAccounts?: Account[];
  publicRecords: PublicRecord[];
  inquiries?: Inquiry[];
  employment?: Employment[];
}

export interface Account {
  accountNumber: string;
  type: AccountType;
  creditor: string;
  status: AccountStatus;
  balance: number;
  creditLimit?: number;
  monthlyPayment?: number;
  openDate: Date;
  closeDate?: Date;
  paymentHistory?: PaymentRecord[];
}

export enum AccountType {
  CREDIT_CARD = 'CREDIT_CARD',
  AUTO_LOAN = 'AUTO_LOAN',
  MORTGAGE = 'MORTGAGE',
  STUDENT_LOAN = 'STUDENT_LOAN',
  PERSONAL_LOAN = 'PERSONAL_LOAN',
  HOME_EQUITY = 'HOME_EQUITY',
  OTHER = 'OTHER'
}

export enum AccountStatus {
  OPEN = 'OPEN',
  CLOSED = 'CLOSED',
  PAID_CLOSED = 'PAID_CLOSED',
  CHARGE_OFF = 'CHARGE_OFF',
  CHARGED_OFF = 'CHARGED_OFF', // Alias for compatibility
  COLLECTION = 'COLLECTION',
  SETTLED = 'SETTLED',
  FORECLOSURE = 'FORECLOSURE',
  REPOSSESSION = 'REPOSSESSION'
}

export interface PaymentRecord {
  date: Date | string;
  status: PaymentStatus | string;
  amountPaid?: number;
  amountDue?: number;
  daysLate?: number;
}

export enum PaymentStatus {
  CURRENT = 'CURRENT',
  LATE_30 = 'LATE_30',
  LATE_60 = 'LATE_60',
  LATE_90 = 'LATE_90',
  LATE_120_PLUS = 'LATE_120_PLUS',
  CHARGE_OFF = 'CHARGE_OFF',
  COLLECTION = 'COLLECTION',
  NOT_REPORTED = 'NOT_REPORTED'
}

export interface PublicRecord {
  type: PublicRecordType;
  filingDate: Date;
  resolvedDate?: Date;
  amount?: number;
  courtName?: string;
  caseNumber?: string;
  status: PublicRecordStatus;
}

export enum PublicRecordType {
  BANKRUPTCY_CHAPTER_7 = 'BANKRUPTCY_CHAPTER_7',
  BANKRUPTCY_CHAPTER_13 = 'BANKRUPTCY_CHAPTER_13',
  TAX_LIEN = 'TAX_LIEN',
  CIVIL_JUDGMENT = 'CIVIL_JUDGMENT',
  COLLECTION = 'COLLECTION'
}

export enum PublicRecordStatus {
  FILED = 'FILED',
  DISMISSED = 'DISMISSED',
  DISCHARGED = 'DISCHARGED',
  SATISFIED = 'SATISFIED',
  RELEASED = 'RELEASED',
  ACTIVE = 'ACTIVE'
}

export interface Inquiry {
  creditor: string;
  type: InquiryType;
  date: Date;
  purpose?: string;
}

export enum InquiryType {
  HARD = 'HARD',
  SOFT = 'SOFT'
}

export interface SearchResult {
  fullName: string;
  ssn: string;
}

export interface CreditReportRequest {
  ssn: string;
}

export interface SearchRequest {
  firstName?: string;
  lastName?: string;
}