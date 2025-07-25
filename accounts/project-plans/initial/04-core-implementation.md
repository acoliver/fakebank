# Phase 4 – Core Implementation (accounts)

## Goal

Replace all stubs with working implementations focusing on core functionality: database operations, account CRUD, monthly snapshots, and basic service integration. All Phase 3 tests for core features should pass.

## Deliverables

### Database Implementation
- Implement `src/config/database.ts` with SQLite connection and migrations
- Complete `src/models/Account.ts` entity with all fields and JSON column
- Complete `src/models/AccountSnapshot.ts` entity with monthly data
- Add database indexes for performance

### Core Services
- Implement `src/services/AccountService.ts`:
  - `createAccount()` with account number generation
  - `getAccountById()` with status filtering
  - `getAccountsByConsumerId()` returning all accounts
  - `updateAccount()` with metadata updates
  - `deleteAccount()` (soft delete by setting status)
  - `createMonthlySnapshot()` with proper date calculation
  - `getAccountHistory()` with date range filtering

### Utilities
- Implement `src/utils/accountNumberGenerator.ts`:
  - Credit card: 16-digit with issuer prefixes (4xxx Visa, 5xxx Mastercard, 3xxx Amex)
  - Checking/Savings: 10-digit format
  - IRA: "IRA-" + 7 digits
  - 401k: "401K-" + 7 digits
  - Mortgage: "MTG-" + 10 digits
  - Implement Luhn algorithm for credit card validation

- Implement `src/utils/dateUtils.ts`:
  - `getStatementDate()` - Calculate 15th or next business day
  - `isBusinessDay()` - Check weekends and basic holidays
  - `getNextBusinessDay()` - Find next valid business day
  - `getDateRange()` - Parse and validate date ranges

### Basic Integration
- Implement `src/services/ConsumerService.ts`:
  - Constructor accepting consumer service URL
  - `getConsumerById()` - Fetch consumer details
  - `searchConsumersByName()` - Name-based search
  - Error handling for service unavailable

- Implement `src/services/SecurityService.ts`:
  - Constructor accepting security service URL
  - `verifyToken()` - Validate JWT tokens
  - Token caching (< 1 minute)
  - Error handling for invalid tokens

### Controllers
- Implement `src/controllers/HealthController.ts`:
  - Basic health check always returns 200
  - Detailed health check (authenticated) shows consumer service status

- Implement `src/controllers/AccountController.ts`:
  - Basic CRUD operations
  - Search endpoints
  - History queries
  - Input validation using Joi schemas

## Checklist (implementer)

- [ ] Set up SQLite database with TypeORM
- [ ] Implement Account entity with proper types and JSON metadata
- [ ] Implement AccountSnapshot entity with all monthly fields
- [ ] Create database migrations and indexes
- [ ] Implement account number generation with validation
- [ ] Implement date utilities for statement dates
- [ ] Implement core AccountService methods
- [ ] Add transaction support for snapshot creation
- [ ] Implement basic ConsumerService client
- [ ] Implement basic SecurityService client
- [ ] Complete HealthController with both endpoints
- [ ] Complete AccountController CRUD operations
- [ ] Add proper error handling and logging
- [ ] Ensure all core unit tests pass

## Self-verify

```bash
# Run core unit tests
npm test test/unit/services/AccountService.test.ts
npm test test/unit/utils/accountNumberGenerator.test.ts
npm test test/unit/utils/dateUtils.test.ts
npm test test/unit/controllers/HealthController.test.ts

# Check database operations
npm test test/integration/database/

# Verify no more NotYetImplemented in core files
! grep -r "NotYetImplemented" src/services/AccountService.ts src/utils/accountNumberGenerator.ts src/utils/dateUtils.ts

# Run TypeScript and linting
npm run typecheck
npm run lint

# Test basic server startup
npm run dev
# Should start without crashing (may fail on missing consumer service)
```

## Continue to Phase 5

After completing all checklist items and self-verification, proceed to Phase 5 - Integration & Search Implementation.