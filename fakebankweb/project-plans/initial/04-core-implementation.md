# Phase 4 – Core Implementation (initial)

## Goal

Implement all core functionality including service integrations, authentication, customer management, and audit logging to make all Phase 3 tests pass.

## Deliverables

- **Implemented service client wrappers** integrating with actual backend services
- **Working authentication** with JWT token management and role-based access
- **Customer search and aggregation** combining data from multiple services
- **Credit application processing** with all product types and risk assessment
- **Audit logging system** with SQLite storage and query capabilities
- **API routes** for all backend operations
- **Error handling** with proper error boundaries and user feedback
- **Environment configuration** with validation and defaults
- **Database initialization** for audit log storage
- **Type-safe service contracts** matching backend APIs

## Checklist (implementer)

- [ ] Implement SecurityClient wrapper using the actual security service client
- [ ] Implement AccountsClient wrapper using the actual accounts service client
- [ ] Implement ConsumerClient wrapper using the actual consumer service client
- [ ] Implement CreditRatingClient wrapper using the actual credit rating service client
- [ ] Implement RiskAssessmentClient wrapper using the actual risk assessment service client
- [ ] Create AuthService with login, logout, and token management
- [ ] Create CustomerService aggregating data from consumer and accounts services
- [ ] Create ApplicationService handling all credit product applications
- [ ] Create AuditService with SQLite persistence and querying
- [ ] Implement all API routes with proper authentication middleware
- [ ] Add comprehensive error handling and logging
- [ ] Set up database migrations for audit logs
- [ ] Configure environment variables and validation
- [ ] Ensure all Phase 3 tests pass
- [ ] Add any additional regression tests discovered during implementation

## Self-verify

```bash
# All tests should pass
npm run test

# Type checking passes
npm run typecheck

# Linting passes
npm run lint

# Check service integrations work
grep -r "import.*from.*\.\.\/\.\.\/.*client" src/lib/clients/

# Verify SQLite database initialization
grep -r "CREATE TABLE" src/db/
grep -r "sqlite" package.json

# Check auth middleware implementation
grep -r "Bearer" src/
grep -r "jwt" src/services/AuthService.ts

# Verify no NotYetImplemented errors remain
! grep -r "NotYetImplemented" src/ --include="*.ts" --include="*.tsx" | grep -v "__tests__"

# API routes exist
ls -la src/app/api/*/route.ts

# Environment validation works
grep -r "envalid\|zod.*env" src/lib/env.ts
```

## End note

Proceed to Phase 4a verification.