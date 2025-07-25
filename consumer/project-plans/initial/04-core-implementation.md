# Phase 4 – Core Implementation (initial)

## Goal
Implement all core functionality to make the Phase 3 tests pass. Replace all NotYetImplemented stubs with working code while maintaining type safety and following @docs/TYPESCRIPT_STANDARDS.md.

## Deliverables
- [ ] `/src/utils/idGenerator.ts` - Implement A-999-999-999 format generation [REQ-004]
- [ ] `/src/utils/logger.ts` - Complete Winston logger with proper log levels [REQ-012]
- [ ] `/src/config/index.ts` - Environment and file-based configuration [REQ-010]
- [ ] `/src/models/Customer.ts` - Complete TypeORM entity with soft delete [REQ-003, REQ-005]
- [ ] `/src/services/CustomerService.ts` - Full CRUD implementation with business logic [REQ-001, REQ-008]
- [ ] `/src/middleware/auth.ts` - Bearer token authentication with roles [REQ-007]
- [ ] `/src/middleware/rateLimiter.ts` - Rate limiting implementation [REQ-013]
- [ ] `/src/middleware/errorHandler.ts` - Global error handling
- [ ] `/src/controllers/CustomerController.ts` - REST endpoints implementation [REQ-001, REQ-006]
- [ ] `/src/controllers/HealthController.ts` - Health check implementation [REQ-014]
- [ ] `/src/utils/database.ts` - SQLite connection setup with TypeORM
- [ ] `/src/utils/seeder.ts` - Seed data generation [REQ-015]
- [ ] `/src/index.ts` - Complete Express application setup

## Checklist (implementer)
- [ ] Replace all NotYetImplemented throws with actual implementations
- [ ] Implement customer ID generation with proper randomness
- [ ] Set up SQLite database with proper migrations
- [ ] Implement SSN encryption and masking
- [ ] Ensure SSN search only works via POST
- [ ] Implement soft delete with deletedAt timestamp
- [ ] Add purge endpoint for permanent deletion
- [ ] Enforce 100 record search limit
- [ ] Configure Winston with environment-based log levels
- [ ] Implement Bearer token auth with viewer/editor roles
- [ ] Add rate limiting (100 req/min per API key)
- [ ] Generate realistic seed data on startup
- [ ] All Phase 3 tests must pass
- [ ] No use of 'any' type
- [ ] Follow all TypeScript standards

## Self-verify
```bash
# Run all tests - they should pass now
npm test

# Run specific test suites
npm test -- tests/unit/services/CustomerService.test.ts
npm test -- tests/integration/api/customers.test.ts

# Check coverage meets target
npm test -- --coverage --run
cat coverage/coverage-summary.json | grep -E '"pct":[0-9]+' 

# Verify no more NotYetImplemented
grep -r "throw new NotYetImplemented" src --include="*.ts" && echo "❌ Still have stubs" || echo "✅ All implemented"

# Run linting
npx eslint src --ext .ts

# Check TypeScript compilation
npx tsc --noEmit

# Test the API manually
npm start &
sleep 5
curl -X GET http://localhost:3000/api/v1/health
kill %1
```