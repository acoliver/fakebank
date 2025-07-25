# Phase 2 – Stub Implementation (credit-rating-service)

## Goal

Create compilable stub implementations for all core components of the credit rating service, with each method throwing `NotYetImplemented` errors. This establishes the service architecture and API contracts.

## Deliverables

### Models
- `src/models/Consumer.ts` - TypeORM entity for consumer data
- `src/models/Account.ts` - TypeORM entity for credit accounts
- `src/models/PublicRecord.ts` - TypeORM entity for public records
- `src/models/Inquiry.ts` - TypeORM entity for credit inquiries
- `src/models/Employment.ts` - TypeORM entity for employment history

### Services
- `src/services/CreditReportService.ts` - Core business logic for credit operations
- `src/services/CreditScoreCalculator.ts` - Credit score calculation logic
- `src/services/ConsumerSearchService.ts` - Name-based search functionality
- `src/services/DataGeneratorService.ts` - Test data generation

### Controllers
- `src/controllers/SearchController.ts` - Handles /api/v1/search endpoint
- `src/controllers/CreditReportController.ts` - Handles /api/v1/credit-report/* endpoints
- `src/controllers/HealthController.ts` - Handles /api/v1/health endpoint

### Middleware
- `src/middleware/authMiddleware.ts` - JWT authentication using security client
- `src/middleware/errorHandler.ts` - Global error handling

### Database
- `src/database/connection.ts` - TypeORM database connection setup
- `src/database/seed.ts` - Database seeding script

### Client Library
- `src/client/CreditRatingClient.ts` - Client library for other services
- `src/client/index.ts` - Client library exports
- `src/client/package.json` - Client library package configuration

### Application Setup
- `src/app.ts` - Express application setup
- `src/index.ts` - Application entry point
- `src/routes.ts` - Route configuration

### Utilities
- `src/utils/errors.ts` - Custom error classes including NotYetImplemented

## Checklist (implementer)

- [ ] Create all TypeORM entity models with proper decorators
- [ ] Implement all service classes with stub methods throwing NotYetImplemented
- [ ] Create all controllers with proper route handlers
- [ ] Implement authentication middleware using security client
- [ ] Set up error handling middleware
- [ ] Create database connection configuration
- [ ] Implement client library following security service patterns
- [ ] Set up Express application with all middleware
- [ ] Create route configuration
- [ ] Define NotYetImplemented error class
- [ ] Ensure all methods have proper TypeScript return types
- [ ] Verify no 'any' types are used
- [ ] Check all class members have access modifiers

## Implementation Notes

### NotYetImplemented Error
```typescript
export class NotYetImplemented extends Error {
  constructor(feature: string) {
    super(`Feature not yet implemented: ${feature}`);
    this.name = 'NotYetImplemented';
  }
}
```

### Stub Method Pattern
```typescript
public async searchConsumers(firstName?: string, lastName?: string): Promise<ConsumerSearchResult[]> {
  throw new NotYetImplemented('searchConsumers');
}
```

### Entity Relationships
- Consumer has many Accounts
- Consumer has many PublicRecords
- Consumer has many Inquiries
- Consumer has many Employment records
- All relationships use SSN as foreign key

## Self-verify

```bash
# Verify all stub files exist
find src -name "*.ts" -type f | wc -l | grep -E "^[2-9][0-9]|^1[0-9]" || echo "Missing stub files"

# Check for NotYetImplemented in all service methods
grep -r "throw new NotYetImplemented" src/services/ | wc -l | grep -E "[1-9][0-9]*" || echo "Missing NotYetImplemented throws"

# Verify TypeScript compilation
npx tsc --noEmit

# Run ESLint
npx eslint src --ext .ts

# Check for any usage
grep -r "any" src/ --include="*.ts" | grep -v "// eslint-disable" && echo "Found 'any' type usage"

# Verify all methods have return types
grep -E "\\): *{|\\) *{" src/ --include="*.ts" -r && echo "Found methods without return types"
```