# Phase 5 – Integration & Search Implementation (accounts)

## Pre-Phase Checkpoint

**IMPORTANT**: Before starting this phase, run the integration checkpoint:
```bash
bash project-plans/initial/04b-integration-checkpoint.md
```

This will ensure the consumer and security client libraries are available. The checkpoint will wait up to 30 minutes for each service to be ready.

## Goal

Implement advanced search capabilities, complete service integrations, authentication middleware, and all remaining API endpoints. All integration tests should pass after this phase.

## Deliverables

### Authentication Middleware
- Complete `src/middleware/auth.ts`:
  - JWT token extraction from Authorization header
  - Token verification via SecurityService
  - User context injection into request
  - Role-based access control
  - Handle missing/invalid tokens appropriately

### Advanced Search Implementation
- Extend `src/services/AccountService.ts`:
  - `searchAccounts()` with multiple filters
  - `getAccountByNumber()` with consumer lookup
  - `searchByConsumerName()` integrating with consumer service
  - `getAccountsByType()` with pagination
  - Support for includeClosedfalse parameter

### Complete API Routes
- Implement all routes in `src/routes/account.routes.ts`:
  - GET /api/v1/accounts - List with filters
  - POST /api/v1/accounts - Create new account
  - GET /api/v1/accounts/:id - Get single account
  - PUT /api/v1/accounts/:id - Update account
  - DELETE /api/v1/accounts/:id - Soft delete
  - POST /api/v1/accounts/search - Complex search
  - GET /api/v1/accounts/by-number/:number - Find by account number
  - GET /api/v1/accounts/consumer/:consumerId - Get consumer's accounts
  - GET /api/v1/accounts/:id/history - Get account history

### Authorization Logic
- Implement role-based permissions in controllers:
  - CUSTOMER_SERVICE: Read access, 3-month history limit
  - BRANCH_MANAGER: Full access to branch accounts
  - SUPERVISOR: Full access to all accounts
  - INFORMATION: Read-only aggregated data
  - Enforce history access restrictions by role

### Error Handling
- Complete `src/middleware/errorHandler.ts`:
  - Structured error responses
  - Appropriate HTTP status codes
  - Security error masking
  - Request ID tracking
  - Consumer service unavailable handling

### Integration Enhancements
- Enhance ConsumerService:
  - Batch consumer lookups for efficiency
  - Proper error messages for 404s
  - Connection pooling/reuse

- Enhance SecurityService:
  - Token expiry handling
  - Refresh token support preparation
  - Detailed error reasons

## Checklist (implementer)

- [ ] Implement JWT token extraction and verification
- [ ] Add role-based middleware functions
- [ ] Implement account search with filters
- [ ] Add consumer name search integration
- [ ] Complete all API route handlers
- [ ] Add authorization checks to each endpoint
- [ ] Implement history access restrictions by role
- [ ] Add proper pagination to list endpoints
- [ ] Complete error handling middleware
- [ ] Add request logging middleware
- [ ] Enhance service clients with better error handling
- [ ] Add input validation to all endpoints
- [ ] Implement includeClosed query parameter
- [ ] Ensure all integration tests pass

## Self-verify

```bash
# Run integration tests
npm test test/integration/routes/account.routes.test.ts
npm test test/integration/routes/health.routes.test.ts
npm test test/integration/services/account-consumer.integration.test.ts

# Test authentication middleware
npm test test/unit/middleware/auth.test.ts

# Verify all routes are implemented
grep -r "router\." src/routes/account.routes.ts | wc -l  # Should show 9+ routes

# Check for NotYetImplemented in middleware
! grep -r "NotYetImplemented" src/middleware/

# Test with curl (requires running server)
# npm run dev
# curl http://localhost:3002/api/v1/health
# curl http://localhost:3002/api/v1/accounts -H "Authorization: Bearer <token>"

# Run all integration tests
npm test test/integration/

# Check TypeScript and linting
npm run typecheck
npm run lint
```

## Continue to Phase 6

After completing all checklist items and self-verification, proceed to Phase 6 - Client Library & Docker.