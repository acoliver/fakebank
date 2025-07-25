# Phase 3 – TDD Specification (initial)

## Goal
Write comprehensive test suites for all components as if they were fully implemented. Tests must assert actual behavior, not stub errors. This phase defines the complete specification through tests.

## Deliverables
- [ ] `/tests/unit/utils/idGenerator.test.ts` - Test customer ID generation format [REQ-004]
- [ ] `/tests/unit/utils/logger.test.ts` - Test Winston logger configuration [REQ-012]
- [ ] `/tests/unit/services/CustomerService.test.ts` - Full CRUD operation tests [REQ-001, REQ-003, REQ-005, REQ-008]
- [ ] `/tests/unit/middleware/auth.test.ts` - Test viewer/editor role authorization [REQ-007]
- [ ] `/tests/unit/middleware/rateLimiter.test.ts` - Test rate limiting behavior [REQ-013]
- [ ] `/tests/integration/api/customers.test.ts` - REST API endpoint tests [REQ-001, REQ-006, REQ-008]
- [ ] `/tests/integration/api/health.test.ts` - Health check endpoint tests [REQ-014]
- [ ] `/tests/integration/database/customer.test.ts` - Database operations and soft delete [REQ-003, REQ-005]
- [ ] `/tests/integration/client/CustomerClient.test.ts` - Client library integration tests [REQ-009]
- [ ] `/tests/e2e/customer-lifecycle.test.ts` - Full customer lifecycle including search [REQ-006]
- [ ] `/tests/fixtures/customers.ts` - Test data generators
- [ ] `/tests/utils/testDb.ts` - Test database setup/teardown utilities

## Checklist (implementer)
- [ ] Write all tests assuming full implementation exists
- [ ] Do NOT assert NotYetImplemented errors
- [ ] Cover happy paths, edge cases, and error scenarios
- [ ] Test customer ID format validation (A-999-999-999)
- [ ] Test SSN masking and POST-only search
- [ ] Test soft delete and purge functionality
- [ ] Test search result limits (max 100)
- [ ] Test authentication and authorization
- [ ] Test rate limiting thresholds
- [ ] Include performance assertions where applicable
- [ ] Reference REQ tags in test comments
- [ ] Use Vitest as specified in TESTING_GUIDE.md
- [ ] Achieve >90% code coverage target

## Self-verify
```bash
# Check test files exist
find tests -name "*.test.ts" | wc -l

# Verify NO tests check for NotYetImplemented
grep -r "NotYetImplemented" tests --include="*.test.ts" && echo "❌ Found NotYetImplemented in tests" || echo "✅ No stub assertions"

# Verify NO tests use .toThrow for stub errors
grep -r "toThrow" tests --include="*.test.ts" | grep -i "not.*implement" && echo "❌ Found stub error assertions"

# Check for REQ tags in tests
grep -r "REQ-" tests --include="*.test.ts" | sort -u

# Verify tests import from src using aliases
grep -r "from ['\"]@" tests --include="*.test.ts" | head -5

# Run tests (will fail until implementation)
npm test || echo "Tests fail as expected until implementation"

# Check test structure follows standards
npx eslint tests --ext .ts
```