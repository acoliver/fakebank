# Phase 3 – TDD Specification (credit-rating-service)

## Goal

Write comprehensive test specifications that define the complete behavior of the credit rating service. All tests must assert the final intended behavior as if the implementation already existed (no reverse tests).

## Deliverables

### Model Tests
- `test/models/Consumer.test.ts` - Consumer entity validation and relationships
- `test/models/Account.test.ts` - Account entity validation
- `test/models/PublicRecord.test.ts` - Public record entity validation
- `test/models/Inquiry.test.ts` - Inquiry entity validation
- `test/models/Employment.test.ts` - Employment entity validation

### Service Tests
- `test/services/CreditReportService.test.ts` - Credit report generation logic
- `test/services/CreditScoreCalculator.test.ts` - Score calculation algorithm
- `test/services/ConsumerSearchService.test.ts` - Search functionality
- `test/services/DataGeneratorService.test.ts` - Test data generation

### Controller Tests
- `test/controllers/SearchController.test.ts` - Search endpoint behavior
- `test/controllers/CreditReportController.test.ts` - Credit report endpoints
- `test/controllers/HealthController.test.ts` - Health check endpoint

### Middleware Tests
- `test/middleware/authMiddleware.test.ts` - Authentication and authorization
- `test/middleware/errorHandler.test.ts` - Error handling behavior

### Integration Tests
- `test/integration/api.test.ts` - Full API integration tests
- `test/integration/auth.test.ts` - Authentication flow tests
- `test/integration/database.test.ts` - Database operations

### Client Library Tests
- `test/client/CreditRatingClient.test.ts` - Client library functionality

## Test Coverage Requirements

Each test file must include comments referencing the requirements they cover:

### Search Functionality Tests
- REQ-003: Name-based search with multiple results
- REQ-016: Search endpoint API contract
- REQ-020: Authentication requirement

### Credit Report Tests  
- REQ-004: Soft pull data requirements
- REQ-005: Hard pull data requirements
- REQ-006: Hard pull inquiry recording
- REQ-017, REQ-018: API endpoint contracts

### Authentication Tests
- REQ-001: JWT authentication
- REQ-002: Role-based access control
- REQ-020: Endpoint authentication

### Data Model Tests
- REQ-007: SSN as primary key
- REQ-011: Account types
- REQ-012: Public record types
- REQ-013: Account data fields
- REQ-014: Payment history structure
- REQ-010: Employment data

### Score Calculation Tests
- REQ-015: Rule-based calculation
- REQ-008: FICO score range (300-850)

### Client Library Tests
- REQ-021: TypeScript patterns
- REQ-022: Client method signatures
- REQ-023: Authentication handling
- REQ-024: Async/await patterns

## Test Scenarios to Cover

### Search Tests
- Search by first name only
- Search by last name only  
- Search by full name
- Search with no matches
- Search with multiple matches
- Search without authentication (should fail)
- Search with INFORMATION role (should fail)

### Soft Pull Tests
- Valid SSN returns current accounts only
- Includes credit score
- Includes public records
- Excludes closed accounts
- Excludes payment history
- Excludes employment data
- No inquiry recorded
- Invalid SSN returns 404
- Missing authentication fails

### Hard Pull Tests
- Valid SSN returns full report
- Includes all soft pull data
- Includes closed accounts
- Includes full payment history
- Includes employment data
- Records inquiry with date
- Multiple hard pulls create multiple inquiries
- Invalid SSN returns 404

### Credit Score Tests
- Score within 300-850 range
- Payment history affects score
- Credit utilization affects score
- Account age affects score
- Credit mix affects score
- Public records reduce score
- Consistent score for same SSN

### Data Generation Tests
- Generates exactly 500 consumers
- Normal distribution of scores
- Realistic account types mix
- Valid payment histories
- Appropriate public records distribution
- Employment history present

## Checklist (implementer)

- [ ] Create all test files with proper imports
- [ ] Write comprehensive tests for all endpoints
- [ ] Include positive, negative, and edge cases
- [ ] Test all error conditions
- [ ] Test authentication and authorization
- [ ] Test data validation
- [ ] Include REQ-XXX comments in tests
- [ ] Mock external dependencies (security client)
- [ ] Use proper async/await in all tests
- [ ] No tests expecting NotYetImplemented
- [ ] Achieve >90% code coverage target
- [ ] All tests use proper TypeScript types

## Self-verify

```bash
# Check all test files exist
find test -name "*.test.ts" -type f | wc -l | grep -E "^1[5-9]|^[2-9][0-9]" || echo "Missing test files"

# Verify no reverse tests
grep -r "NotYetImplemented" test/ --include="*.ts" | grep -E "toThrow|\.throw|catch|expect" && echo "Found reverse tests"

# Check for REQ tags
grep -r "REQ-" test/ --include="*.ts" | wc -l | grep -E "[2-9][0-9]" || echo "Missing requirement references"

# Run tests (they should fail since implementation is stubs)
npm test || echo "Tests failed as expected with stubs"

# Check test file structure
grep -r "describe\\|it\\|test" test/ --include="*.ts" | wc -l | grep -E "[1-9][0-9][0-9]" || echo "Insufficient test cases"
```