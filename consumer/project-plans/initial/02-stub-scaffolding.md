# Phase 2 – Stub Scaffolding (initial)

## Goal
Create compilable skeleton code for all major components, with every method throwing NotYetImplemented errors. This establishes the full API surface and type contracts.

## Deliverables
- [ ] `/src/types/index.ts` - Core type definitions (Customer, ApiResponse, etc.)
- [ ] `/src/shared/types.ts` - Shared types between client and server
- [ ] `/src/utils/errors.ts` - Custom error classes including NotYetImplemented
- [ ] `/src/utils/logger.ts` - Winston logger configuration
- [ ] `/src/utils/idGenerator.ts` - Customer ID generation utility (stub)
- [ ] `/src/config/index.ts` - Configuration management
- [ ] `/src/models/Customer.ts` - TypeORM entity definition
- [ ] `/src/services/CustomerService.ts` - Business logic layer (all methods stub)
- [ ] `/src/middleware/auth.ts` - Authentication middleware (stub)
- [ ] `/src/middleware/rateLimiter.ts` - Rate limiting middleware (stub)
- [ ] `/src/middleware/errorHandler.ts` - Global error handler
- [ ] `/src/controllers/CustomerController.ts` - REST endpoints (all stub)
- [ ] `/src/controllers/HealthController.ts` - Health check endpoint (stub)
- [ ] `/src/client/CustomerClient.ts` - TypeScript client library (all methods stub)
- [ ] `/src/index.ts` - Application entry point with Express setup

## Checklist (implementer)
- [ ] Define all TypeScript interfaces following @docs/TYPESCRIPT_STANDARDS.md
- [ ] Create NotYetImplemented error class
- [ ] Implement Winston logger configuration (no console.log allowed)
- [ ] Create all service classes with proper access modifiers
- [ ] Ensure all methods have explicit return types
- [ ] Throw NotYetImplemented from every method body
- [ ] Set up Express app structure with middleware pipeline
- [ ] Configure TypeORM connection (stub)
- [ ] Create client library with matching API surface
- [ ] Ensure no use of 'any' type anywhere
- [ ] Follow path alias imports (@services, @utils, etc.)

## Self-verify
```bash
# Compile TypeScript to check for errors
npx tsc --noEmit

# Run ESLint to verify standards
npx eslint src --ext .ts

# Check for any 'any' types
grep -r "any" src --include="*.ts" | grep -v "// any" || echo "No 'any' types found"

# Verify all stubs throw NotYetImplemented
grep -r "throw new NotYetImplemented" src --include="*.ts" | wc -l

# Check for console.log usage (should be none)
grep -r "console\\.log" src --include="*.ts" && echo "❌ Found console.log" || echo "✅ No console.log found"

# Verify explicit return types
npx eslint src --rule '@typescript-eslint/explicit-function-return-type: error' --no-eslintrc
```