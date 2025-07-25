# Phase 4 – Core Implementation (security)

## Goal

Implement all business logic, API endpoints, and client library functionality to make the Phase 3 tests pass.

## Deliverables

- Implement `src/models/User.ts` with TypeORM entity
- Implement `src/controllers/AuthController.ts` with working endpoints
- Implement `src/controllers/UserController.ts` with CRUD operations
- Implement `src/controllers/HealthController.ts` with health check
- Implement `src/services/AuthService.ts` with bcrypt password handling
- Implement `src/services/UserService.ts` with user management
- Implement `src/services/TokenService.ts` with JWT operations
- Implement `src/middleware/auth.ts` with token validation
- Implement `src/middleware/errorHandler.ts` with proper error handling
- Implement `src/middleware/rateLimiter.ts` with 5/min limit
- Implement `src/utils/idGenerator.ts` for U-999-999-999 format
- Implement `src/utils/validators.ts` for request validation
- Implement `src/client/SecurityClient.ts` with HTTP calls
- Update `src/config/index.ts` with JWT secret and database config
- Implement database initialization and seed data

## Checklist (implementer)

- [ ] Replace all NotYetImplementedError throws with real implementations
- [ ] Set up TypeORM with SQLite database
- [ ] Implement User entity with all required fields
- [ ] Implement login endpoint with bcrypt password verification
- [ ] Implement token generation with 1-hour expiry
- [ ] Implement token verification endpoint
- [ ] Implement token refresh endpoint
- [ ] Implement user CRUD with SUPERVISOR role checks
- [ ] Implement health check returning version and status
- [ ] Implement auth middleware with Bearer token parsing
- [ ] Implement error handler with proper status codes
- [ ] Implement rate limiter using express-rate-limit
- [ ] Implement ID generator with correct format
- [ ] Implement request validators using class-validator
- [ ] Implement SecurityClient with axios or fetch
- [ ] Add seed data creation on startup
- [ ] Configure Winston to not log passwords/tokens
- [ ] Ensure all Phase 3 tests pass
- [ ] Verify coverage is >90%

## Self-verify

```bash
npm test
# All tests should pass

npm run test:coverage
# Coverage should be >90%

npm run typecheck
npm run lint

# Verify no NotYetImplementedError remains
grep -r "NotYetImplementedError" src/ --include="*.ts" | grep -v "class NotYetImplementedError"
# Should return nothing
```

## Implementation Notes

- Use bcrypt with 10 rounds for password hashing
- Store JWT_SECRET in environment variable
- Use SQLite with TypeORM for simplicity
- Implement proper error handling with specific error types
- Never return passwordHash in API responses
- Log authentication events but not passwords/tokens
- Use class-validator for DTO validation
- Implement cache in SecurityClient for token verifications
- Seed users: admin/Admin123!, manager1/Manager123!, cs_agent1/Agent123!, analyst1/Analyst123!
- Use transactions for user operations
- Return appropriate HTTP status codes (401 for auth, 403 for permissions)