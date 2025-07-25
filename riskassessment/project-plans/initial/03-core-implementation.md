# Phase 3 – Core Implementation (risk-assessment)

## Goal

Implement all business logic, service integrations, and API endpoints to make Phase 2 tests pass, following TypeScript standards and architectural patterns from other services.

## Deliverables

### Core Services
- `src/services/RiskAssessmentService.ts` - Full implementation with:
  - Consumer validation via consumer client
  - Credit report retrieval with caching
  - Account history analysis
  - Assessment persistence
  - Audit trail management

- `src/services/RiskCalculationService.ts` - Complete calculation engine:
  - Credit score normalization (300-850 → 0-100)
  - Bank relationship scoring algorithm
  - 60/40 weighted calculation
  - Override rule application
  - Product-specific adjustments
  - 1-5 risk level mapping

### External Service Clients
- `src/lib/consumer-client/index.ts` - Consumer service integration
- `src/lib/account-client/index.ts` - Account service integration  
- `src/lib/credit-rating-client/index.ts` - Credit rating integration
- `src/lib/security-client/index.ts` - Security service integration

### API Implementation
- `src/controllers/RiskAssessmentController.ts`:
  - POST /api/v1/risk-assessment
  - GET /api/v1/risk-assessment/consumer/:consumerId
  - GET /api/v1/risk-assessment/:id
  - GET /api/v1/risk-assessment/history/:consumerId

### Data Layer
- `src/models/RiskAssessment.ts` - Complete TypeORM entity
- `src/repositories/RiskAssessmentRepository.ts` - Data access layer
- `src/database/index.ts` - Database configuration

### Supporting Components
- `src/middleware/authMiddleware.ts` - JWT validation
- `src/utils/cache.ts` - Token/credit report caching
- `src/utils/idGenerator.ts` - R-XXX-XXX-XXX format
- `src/shared/types.ts` - Shared type definitions

## Implementation Details

### Risk Calculation Algorithm
```typescript
// Credit Score Normalization (300-850 → 0-100)
const normalizedCredit = ((creditScore - 300) / 550) * 100;

// Bank Relationship Factors:
// - Account age: 25% (oldest account in months / 120, max 1.0)
// - Payment history: 35% (on-time payments / total payments)
// - Total relationship value: 20% (log scale of total deposits + investments)
// - Product diversity: 20% (unique product types / 4)

// Override Rules:
// - Bankruptcy with FakeBank: automatic risk 5
// - >3 missed payments in 12 months: +1 risk level
// - DTI > 50%: +1 risk level  
// - Credit score 800+ AND bank score 90+: -1 risk level

// Risk Level Mapping (industry distribution):
// Score 0-10: Risk 5 (10%)
// Score 11-25: Risk 4 (15%)
// Score 26-50: Risk 3 (35%)
// Score 51-75: Risk 2 (30%)
// Score 76-100: Risk 1 (10%)
```

## Checklist (implementer)

- [ ] Implement all service methods replacing NotYetImplemented
- [ ] Integrate with external service clients
- [ ] Implement caching with 5-minute TTL
- [ ] Add comprehensive error handling
- [ ] Implement audit trail with 90-day retention
- [ ] Configure database with proper indices
- [ ] Add request/response logging
- [ ] Ensure all Phase 2 tests pass
- [ ] Maintain 90%+ code coverage

## Self-verify

```bash
npm run test
# All tests should pass
npm run test -- --coverage
# Coverage should be >90%
npm run typecheck
npm run lint
npm run build
```

## Note

Continue to Phase 3a verification, then Phase 4. Do not stop.