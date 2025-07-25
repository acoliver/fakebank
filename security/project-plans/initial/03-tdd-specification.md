# Phase 3 – TDD Specification (security)

## Goal

Write the full, behavior-driven test suite as if the feature were fully implemented. Tests must assert the final intended behavior and may fail until implementation.

## Deliverables

- `tests/models/User.test.ts` - User entity tests
- `tests/controllers/AuthController.test.ts` - Authentication endpoint tests
- `tests/controllers/UserController.test.ts` - User management endpoint tests
- `tests/controllers/HealthController.test.ts` - Health check tests
- `tests/services/AuthService.test.ts` - Authentication logic tests
- `tests/services/UserService.test.ts` - User management logic tests
- `tests/services/TokenService.test.ts` - JWT operations tests
- `tests/middleware/auth.test.ts` - Auth middleware tests
- `tests/middleware/errorHandler.test.ts` - Error handler tests
- `tests/middleware/rateLimiter.test.ts` - Rate limiter tests
- `tests/utils/idGenerator.test.ts` - ID generation tests
- `tests/utils/validators.test.ts` - Validation tests
- `tests/client/SecurityClient.test.ts` - Client library tests
- `tests/integration/auth.test.ts` - End-to-end authentication flow tests
- `tests/integration/users.test.ts` - End-to-end user management tests

## Checklist (implementer)

- [ ] Write User model tests covering all fields and validation
- [ ] Write AuthController tests for login, verify, refresh endpoints
- [ ] Write UserController tests for all CRUD operations with role checks
- [ ] Write HealthController tests for health endpoint
- [ ] Write AuthService tests for authentication logic and bcrypt
- [ ] Write UserService tests for user management operations
- [ ] Write TokenService tests for JWT generation and verification
- [ ] Write auth middleware tests for token validation and role checks
- [ ] Write error handler tests for different error types
- [ ] Write rate limiter tests verifying 5 attempts per minute limit
- [ ] Write ID generator tests for U-999-999-999 format
- [ ] Write validator tests for request body validation
- [ ] Write SecurityClient tests for all client methods
- [ ] Write integration tests for complete auth flows
- [ ] Write integration tests for user management with auth
- [ ] Include tests for all error scenarios
- [ ] Include tests for edge cases (empty inputs, invalid tokens, etc.)
- [ ] Reference REQ tags in test comments
- [ ] Ensure NO tests assert NotYetImplementedError

## Self-verify

```bash
npm test
# Tests will fail since implementation doesn't exist yet - this is expected
grep -r "NotYetImplementedError\|NotYetImplemented" tests/ | grep -v "node_modules"
# Should return nothing - tests must not reference stub errors

grep -r "REQ-" tests/ | sort -u
# Should show references to requirements
```

## Test Coverage Requirements

Tests must cover:
- All REQ-001 through REQ-018 requirements
- Login with valid/invalid credentials
- Token generation with proper expiry (1 hour)
- Token verification for valid/expired/invalid tokens
- Password hashing with bcrypt (10 rounds)
- User CRUD operations with role-based access
- Rate limiting (5 attempts per minute)
- ID generation in U-999-999-999 format
- Proper error responses and status codes
- Integration with SQLite/TypeORM
- Client library functionality
- No password/token logging

## Implementation Notes

- Use Vitest with proper mocking for external dependencies
- Mock bcrypt, jsonwebtoken, and database operations appropriately
- Test both success and failure paths
- Verify proper TypeScript types in responses
- Test that passwords are never returned in API responses
- Test that only SUPERVISOR role can manage users
- Verify rate limiting resets after 1 minute