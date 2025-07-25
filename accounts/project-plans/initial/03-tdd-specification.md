# Phase 3 – TDD Specification (accounts)

## Goal

Write comprehensive test suites for all functionality as if the implementation already exists. Tests must assert actual behavior (not stub errors) and cover all requirements with >90% coverage target. Include unit, integration, and e2e tests with proper mocking of external services.

## Deliverables

### Unit Tests
- `test/unit/services/AccountService.test.ts` - Account service business logic tests
- `test/unit/services/ConsumerService.test.ts` - Consumer service client tests
- `test/unit/services/SecurityService.test.ts` - Security service client tests
- `test/unit/utils/dateUtils.test.ts` - Date calculation tests
- `test/unit/utils/accountNumberGenerator.test.ts` - Account number generation tests
- `test/unit/middleware/auth.test.ts` - Authentication middleware tests
- `test/unit/controllers/AccountController.test.ts` - Controller logic tests
- `test/unit/controllers/HealthController.test.ts` - Health check tests

### Integration Tests
- `test/integration/routes/account.routes.test.ts` - Account API endpoint tests
- `test/integration/routes/health.routes.test.ts` - Health endpoint tests
- `test/integration/database/account.repository.test.ts` - Database operations tests
- `test/integration/database/snapshot.repository.test.ts` - Snapshot queries tests
- `test/integration/services/account-consumer.integration.test.ts` - Account-Consumer service integration

### E2E Tests
- `test/e2e/account-lifecycle.test.ts` - Complete account lifecycle scenarios
- `test/e2e/history-queries.test.ts` - Historical data query scenarios
- `test/e2e/authorization.test.ts` - Role-based access scenarios

### Test Fixtures and Utilities
- `test/fixtures/accounts.ts` - Sample account data
- `test/fixtures/snapshots.ts` - Sample snapshot data
- `test/fixtures/consumers.ts` - Mock consumer data
- `test/utils/testDatabase.ts` - Test database setup/teardown
- `test/utils/mockServices.ts` - MSW handlers for external services
- `test/utils/testHelpers.ts` - Common test utilities

## Test Coverage Requirements

Each test file must include tests for:

### REQ-001 to REQ-004: Account Model and API
- Creating accounts with all required fields
- Validating account number formats by type
- Rejecting invalid account data
- Proper JSON metadata storage

### REQ-005 to REQ-006: Monthly Snapshots
- Creating monthly snapshots with all fields
- Calculating statement dates (15th or next business day)
- Querying snapshots by date range
- Handling missing months as closed periods

### REQ-007 to REQ-008: Service Integration
- Successful consumer service lookups
- Handling consumer service failures
- JWT token verification via security service
- Handling expired/invalid tokens

### REQ-009: Role-Based Authorization
- CUSTOMER_SERVICE: 3-month history limit
- BRANCH_MANAGER: Full access to branch accounts
- SUPERVISOR: Full access to all accounts
- INFORMATION: Read-only aggregated data

### REQ-010 to REQ-011: Search Capabilities
- Search by consumer ID returning all accounts
- Search by account number returning consumer info
- Filter by account type
- Search by consumer name (via consumer service)
- Date range queries with proper boundaries

### REQ-016 to REQ-022: Operational Requirements
- Health check responses
- Detailed health with consumer service status
- Fast fail when consumer service unavailable
- Including closed accounts by default
- Excluding closed accounts when requested

## Checklist (implementer)

- [ ] Create all test files with proper imports
- [ ] Write unit tests for all service methods
- [ ] Write integration tests for all API endpoints
- [ ] Write e2e tests for complex workflows
- [ ] Create comprehensive test fixtures
- [ ] Set up MSW handlers for external services
- [ ] Implement test database utilities
- [ ] Add REQ-XXX comments linking tests to requirements
- [ ] Ensure NO tests check for NotYetImplemented errors
- [ ] Ensure all tests assert final expected behavior
- [ ] Cover edge cases and error scenarios
- [ ] Test performance requirements where applicable
- [ ] Mock external services properly
- [ ] Use proper TypeScript types in tests

## Self-verify

```bash
# Count test files
find test -name "*.test.ts" | wc -l  # Should be 15+

# Verify no tests check for NotYetImplemented
! grep -r "NotYetImplemented" test --include="*.test.ts" || echo "Found NotYetImplemented in tests"
! grep -r "toThrow" test --include="*.test.ts" | grep -v "Error" || echo "Found stub error assertions"

# Check for REQ tags in tests
grep -r "REQ-" test --include="*.test.ts" | sort -u | wc -l  # Should find most requirements

# Run tests (will fail until implementation)
npm test

# Check test file structure
ls test/unit/services/*.test.ts | wc -l  # Should be 3+
ls test/integration/routes/*.test.ts | wc -l  # Should be 2+
ls test/e2e/*.test.ts | wc -l  # Should be 3+
```

## Continue to Phase 4

After completing all checklist items and self-verification, proceed to Phase 4 - Core Implementation.