# FakeBank Credit Rating Service

## Summary of Objectives

The FakeBank Credit Rating Service simulates a third-party credit reporting agency (like Equifax or Experian) that provides credit scores and credit history reports for demonstration purposes. This service will be used by other FakeBank services to perform credit checks on prospective customers, supporting both soft and hard credit pulls with appropriate inquiry tracking.

## Key Requirements

### Functional Requirements

- [REQ-001] Service must authenticate bank officials using JWT tokens from the security service
- [REQ-002] Only CUSTOMER_SERVICE, BRANCH_MANAGER, and SUPERVISOR roles can perform credit checks
- [REQ-003] Support name-based search returning full name and SSN (multiple results allowed)
- [REQ-004] Support soft credit pulls returning current accounts, balances, limits, status, score, and public records
- [REQ-005] Support hard credit pulls returning full credit history including closed accounts, payment history, collections, and inquiries
- [REQ-006] Hard pulls must record an inquiry entry with "FakeBank, hard pull, [date]"
- [REQ-007] SSN serves as primary key - same SSN always returns same credit score and history
- [REQ-008] Generate 500 test consumers with realistic credit score distribution (300-850 FICO range)
- [REQ-009] Include up to 10 years of credit history per consumer
- [REQ-010] Include employment history (last 3 employers) and current income data

### Data Model Requirements

- [REQ-011] Credit accounts must include: credit cards, auto loans, mortgages, student loans, personal loans
- [REQ-012] Public records must include: bankruptcies (Chapter 7/13), tax liens, civil judgments, collections
- [REQ-013] Each account must track: account number, type, status, balance, limit, payment history, open/close dates
- [REQ-014] Payment history must show monthly status for each account (on-time, 30/60/90+ days late, etc.)
- [REQ-015] Credit scores must be calculated using rule-based system reflecting payment history, utilization, account age, etc.

### API Requirements

- [REQ-016] POST /api/v1/search - Search by first/last name, returns list of {fullName, ssn}
- [REQ-017] POST /api/v1/credit-report/soft - Soft pull requiring SSN, returns limited data
- [REQ-018] POST /api/v1/credit-report/hard - Hard pull requiring SSN, returns full report
- [REQ-019] GET /api/v1/health - Health check endpoint
- [REQ-020] All endpoints except health check require valid JWT authentication

### Client Library Requirements

- [REQ-021] Provide TypeScript client library following security service patterns
- [REQ-022] Client methods: searchConsumers(firstName?, lastName?), pullSoftReport(ssn), pullHardReport(ssn)
- [REQ-023] Client must handle authentication token passing in request headers
- [REQ-024] Client must use async/await patterns with proper error handling

## Pseudocode / High-Level Design

```typescript
// Core data structures
interface CreditReport {
  consumer: ConsumerInfo;
  creditScore: number;
  currentAccounts: Account[];
  closedAccounts?: Account[];  // Only in hard pull
  publicRecords: PublicRecord[];
  inquiries?: Inquiry[];        // Only in hard pull
  employment?: Employment[];    // Only in hard pull
}

interface Account {
  accountNumber: string;
  type: AccountType;
  creditor: string;
  status: AccountStatus;
  balance: number;
  creditLimit?: number;
  monthlyPayment?: number;
  openDate: Date;
  closeDate?: Date;
  paymentHistory?: PaymentRecord[]; // Only in hard pull
}

// Credit score calculation (simplified)
function calculateCreditScore(consumer: ConsumerData): number {
  let score = 650; // Base score
  
  // Payment history (35%)
  score += calculatePaymentHistoryScore(consumer.accounts);
  
  // Credit utilization (30%)
  score += calculateUtilizationScore(consumer.accounts);
  
  // Length of credit history (15%)
  score += calculateHistoryLengthScore(consumer.accounts);
  
  // Credit mix (10%)
  score += calculateCreditMixScore(consumer.accounts);
  
  // New credit/inquiries (10%)
  score += calculateNewCreditScore(consumer.inquiries);
  
  // Public records penalties
  score -= calculatePublicRecordsPenalty(consumer.publicRecords);
  
  return Math.max(300, Math.min(850, score));
}

// API flow
POST /search -> Controller -> Service -> Database query by name -> Return [{fullName, ssn}]
POST /credit-report/soft -> Auth check -> Service -> Get current data only -> Return partial report
POST /credit-report/hard -> Auth check -> Service -> Get full data + add inquiry -> Return full report
```

## Restrictions & Constraints

### Technical Constraints
- Do **not** use any `any` types - all TypeScript must be fully typed
- Follow all rules in `@docs/TYPESCRIPT_STANDARDS.md` including path aliases
- Enforce ESLint rules from `@eslint.config.js` including complexity limits (max 20)
- Maximum 50 lines per function
- Maximum nesting depth of 4
- All functions must have explicit return types
- All class members must have access modifiers
- No console.log statements - use proper logger

### Security Constraints
- Never log sensitive data (SSN, full credit reports)
- Always validate JWT tokens using security service client
- Ensure proper error messages without leaking implementation details
- No direct database access from controllers

### Implementation Constraints
- Use TypeORM for database operations
- Use Express.js for REST API
- Follow TDD approach with >90% test coverage
- All async operations must use async/await (no callbacks)
- Use path aliases (@services, @types, @utils, etc.) instead of relative imports

### Development Constraints
- This is autonomous implementation - no "STOP" instructions in phase files
- Each phase must be independently executable
- No reverse tests (never assert NotYetImplemented)
- Comprehensive test coverage in Phase 2 before implementation

## Performance Targets

- Credit report retrieval: <500ms for soft pull, <1s for hard pull
- Search operations: <200ms for name-based search
- Database seeding: Generate 500 consumers in <30s
- Memory usage: Service should run comfortably in 256MB container