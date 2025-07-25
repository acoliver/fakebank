# Accounts Microservice Implementation Plan

## Summary of Objectives

This project implements a RESTful microservice for managing banking account data and history. The service maintains account metadata, monthly statement snapshots, and relationships to consumers while deferring actual consumer data to the consumer microservice. It provides comprehensive account search capabilities, historical data access, and serves as the account management component in the FakeBank ecosystem. The implementation prioritizes realistic banking patterns, type safety, and seamless integration with both consumer and security services.

## Key Requirements

- [REQ-001] RESTful JSON API with Express.js following banking industry patterns
- [REQ-002] SQLite database with TypeORM using JSON columns for flexible account metadata
- [REQ-003] Account data model supporting multiple types: credit, checking, savings, IRA, 401k, mortgage
- [REQ-004] Realistic account number formats: 16-digit credit cards with issuer prefixes, 10-digit bank accounts, prefixed investment accounts
- [REQ-005] Monthly statement snapshots with balance, payments, interest, fees, and status for up to 24 months
- [REQ-006] Statement dates on the 15th or next business day
- [REQ-007] Integration with @fakebank/customer-client for consumer data lookup
- [REQ-008] Integration with @fakebank/security-client for JWT-based authentication
- [REQ-009] Role-based authorization: CUSTOMER_SERVICE (3mo history), BRANCH_MANAGER (full access), SUPERVISOR (all access), INFORMATION (read-only)
- [REQ-010] Account search by consumer ID, account number, account type, and consumer name (via consumer service)
- [REQ-011] Date range queries for historical data with monthly granularity
- [REQ-012] TypeScript client library for service integration
- [REQ-013] Docker Compose setup with resource limits (256-512MB memory, 0.5-1.0 CPU)
- [REQ-014] OpenAPI/Swagger documentation with examples
- [REQ-015] Winston logging with appropriate log levels, never logging sensitive data
- [REQ-016] Health check endpoint with optional detailed status including consumer service connectivity
- [REQ-017] Post-deployment seed data generator script that aligns with consumer service data
- [REQ-018] Vitest test suite with >90% coverage
- [REQ-019] Full TypeScript implementation following @docs/TYPESCRIPT_STANDARDS.md
- [REQ-020] ESLint configuration matching consumer service with complexity rules (>10 warn, >20 error)
- [REQ-021] Fast fail if consumer service is unavailable
- [REQ-022] Include closed accounts in searches by default with status flag

## High-Level Design

```typescript
// Core account model
interface Account {
  id: string;                    // Auto-generated UUID
  consumerId: string;            // Reference to consumer service
  accountNumber: string;         // Format varies by type
  accountType: AccountType;      // credit, checking, savings, ira, 401k, mortgage
  status: AccountStatus;         // active, suspended, closed
  openedDate: Date;
  closedDate?: Date;
  metadata: AccountMetadata;     // JSON column with type-specific data
  createdAt: Date;
  updatedAt: Date;
}

// Type-specific metadata stored in JSON
interface CreditAccountMetadata {
  issuer: string;               // visa, mastercard, amex
  creditLimit: number;
  apr: number;
  annualFee: number;
  rewardsProgram?: string;
  expiryDate: string;           // MM/YY
  cvv: string;                  // 3-4 digits
}

interface DepositAccountMetadata {
  accountSubtype: string;       // checking, savings
  overdraftProtection: boolean;
  minimumBalance?: number;
  monthlyFee?: number;
}

// Monthly statement snapshot
interface AccountSnapshot {
  id: string;
  accountId: string;
  statementDate: Date;          // 15th or next business day
  statementBalance: number;
  paymentAmount?: number;
  interestCharged?: number;
  feesCharged?: number;
  accountStatus: AccountStatus;
  createdAt: Date;
}

// API structure
/api/v1/health                          GET
/api/v1/health/detailed                 GET (authenticated)
/api/v1/accounts                        GET, POST
/api/v1/accounts/:id                    GET, PUT, DELETE
/api/v1/accounts/search                 POST
/api/v1/accounts/by-number/:number      GET
/api/v1/accounts/consumer/:consumerId   GET
/api/v1/accounts/:id/history            GET (with date range params)

// Client library usage
import { AccountsClient } from '@fakebank/accounts-client';
import { SecurityClient } from '@fakebank/security-client';

const accountsClient = new AccountsClient({
  baseUrl: 'http://localhost:3002',
  securityClient: securityClient
});

const accounts = await accountsClient.getAccountsByConsumer('C-123-456-789');
const history = await accountsClient.getAccountHistory(accountId, { 
  startDate: '2024-01-01',
  endDate: '2024-12-31'
});
```

## Restrictions & Constraints

- **Do NOT use** any type as function parameters or return types
- **Do NOT use** console.log directly; always use the Winston logger
- **Do NOT use** relative imports beyond one level; use path aliases (@services, @models, @middleware, etc.)
- **Do NOT use** synchronous file operations
- **Do NOT create** unnecessary files or documentation unless specified in the plan
- **Do NOT implement** rate limiting in this version
- **Do NOT cache** consumer service responses
- **Always use** explicit return types for all functions
- **Always use** access modifiers for class members
- **Always handle** unknown types in catch blocks properly
- **Always verify** JWT tokens via security service for protected endpoints
- **Never store** or log sensitive account numbers without masking
- **Never allow** unauthenticated access except to /health endpoint
- **Limit** memory usage to 512MB per container
- **Enforce** ESLint complexity rules: cyclomatic complexity >10 warning, >20 error

## Performance Targets

- API response time: <150ms for single account operations
- Bulk operations: Process 100 accounts in <500ms
- History queries: Return 24 months of data in <200ms
- Container startup: <15 seconds including consumer service verification
- Memory usage: <256MB under normal load
- SQLite query time: <20ms for indexed searches