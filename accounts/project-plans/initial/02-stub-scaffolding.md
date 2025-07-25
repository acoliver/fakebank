# Phase 2 – Stub Scaffolding (accounts)

## Goal

Create all component stubs with proper TypeScript interfaces and types, throwing `NotYetImplemented` errors from all methods. Set up the Express application structure, configure Winston logger, and define all API contracts.

## Deliverables

- `src/app.ts` - Express application setup with middleware
- `src/server.ts` - Server entry point
- `src/config/index.ts` - Configuration management
- `src/config/database.ts` - TypeORM configuration
- `src/utils/logger.ts` - Winston logger setup
- `src/utils/errors.ts` - Custom error classes including NotYetImplemented
- `src/types/index.ts` - Shared TypeScript interfaces
- `src/types/account.types.ts` - Account-specific types
- `src/types/security.types.ts` - Security/auth types
- `src/models/Account.ts` - TypeORM Account entity
- `src/models/AccountSnapshot.ts` - TypeORM AccountSnapshot entity
- `src/services/AccountService.ts` - Account business logic stub
- `src/services/ConsumerService.ts` - Consumer service integration stub
- `src/services/SecurityService.ts` - Security service integration stub
- `src/middleware/auth.ts` - Authentication middleware stub
- `src/middleware/errorHandler.ts` - Error handling middleware
- `src/middleware/requestLogger.ts` - Request logging middleware
- `src/controllers/AccountController.ts` - Account route handlers stub
- `src/controllers/HealthController.ts` - Health check handlers stub
- `src/routes/index.ts` - Route registration
- `src/routes/account.routes.ts` - Account route definitions
- `src/routes/health.routes.ts` - Health route definitions
- `src/utils/validation.ts` - Joi validation schemas
- `src/utils/dateUtils.ts` - Date calculation utilities stub
- `src/utils/accountNumberGenerator.ts` - Account number generation stub

## Checklist (implementer)

- [ ] Create NotYetImplemented error class
- [ ] Set up Winston logger with console and file transports
- [ ] Define all TypeScript interfaces for accounts, snapshots, and API contracts
- [ ] Create TypeORM entities with proper decorators
- [ ] Implement Express app with all middleware
- [ ] Create all service classes with stubbed methods
- [ ] Create all controller classes with stubbed handlers
- [ ] Set up route definitions with proper paths
- [ ] Configure TypeORM connection
- [ ] Add Joi validation schemas for all endpoints
- [ ] Ensure all methods throw NotYetImplemented
- [ ] Ensure all files use path aliases (no deep relative imports)
- [ ] Ensure all functions have explicit return types
- [ ] Ensure all class members have access modifiers

## Self-verify

```bash
# Verify all files exist
find src -name "*.ts" | wc -l  # Should show ~25 files

# Check for NotYetImplemented usage
grep -r "NotYetImplemented" src | wc -l  # Should find many instances

# Verify no 'any' types
! grep -r ": any" src --include="*.ts" || echo "Found 'any' types"

# Check TypeScript compilation
npm run typecheck

# Check ESLint
npm run lint

# Verify server starts (will fail fast due to missing consumer service)
npm run dev
# Expect: Server should start and immediately fail with consumer service connection error
```

## Continue to Phase 3

After completing all checklist items and self-verification, proceed to Phase 3 - TDD Specification.