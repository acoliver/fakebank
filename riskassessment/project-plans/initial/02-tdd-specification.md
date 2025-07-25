# Phase 2 – TDD Specification (risk-assessment)

## Goal

Write comprehensive test specifications for all components as if the implementation were complete, covering all requirements, edge cases, and error scenarios. Tests must assert final behavior, not stub errors.

## Deliverables

- `tests/services/RiskAssessmentService.test.ts` - Service layer tests
- `tests/services/RiskCalculationService.test.ts` - Calculation engine tests
- `tests/controllers/RiskAssessmentController.test.ts` - API endpoint tests
- `tests/models/RiskAssessment.test.ts` - Entity validation tests
- `tests/integration/api.test.ts` - Full API integration tests
- `tests/integration/overrides.test.ts` - Override rule tests
- `tests/utils/test-helpers.ts` - Test utilities and fixtures
- `tests/setup.ts` - Test configuration
- `vitest.config.ts` - Vitest configuration

## Test Coverage Requirements

### RiskAssessmentService Tests
- [REQ-001] Credit rating service integration
- [REQ-002] Consumer validation
- [REQ-003] Account history retrieval
- [REQ-008] 90-day audit trail persistence
- [REQ-010] Caching behavior
- Error handling for external service failures

### RiskCalculationService Tests
- [REQ-004] 1-5 scale mapping with industry distribution
- [REQ-005] 60/40 weight calculation
- [REQ-006] Override rules:
  - Bankruptcy with FakeBank debt → automatic score 5
  - >3 missed payments in 12 months → increase score by 1
  - DTI > 50% → increase score by 1
  - Perfect credit + positive bank history → decrease by 1
- [REQ-007] Product-specific calculations:
  - Credit cards: utilization weight
  - Mortgages: LTV considerations
  - Auto loans: income verification
  - Personal loans: unsecured risk premium

### API Integration Tests
- [REQ-009] Role-based access (INFORMATION read, CUSTOMER_SERVICE write)
- [REQ-011] Comprehensive logging verification
- [REQ-012] RESTful endpoints:
  - POST /api/v1/risk-assessment
  - GET /api/v1/risk-assessment/consumer/:consumerId
  - GET /api/v1/risk-assessment/:id
  - GET /api/v1/risk-assessment/history/:consumerId
- [REQ-013] Health check endpoint

### Edge Cases
- Consumer not found
- Credit report unavailable
- No bank accounts
- Mixed positive/negative history
- Concurrent assessment requests
- Cache invalidation

## Checklist (implementer)

- [ ] Configure Vitest with coverage thresholds (90%)
- [ ] Write all test files with proper REQ tags
- [ ] Mock external service clients
- [ ] Create comprehensive test fixtures
- [ ] Test happy paths, edge cases, and errors
- [ ] Verify tests run but fail (no implementations yet)
- [ ] No tests assert NotYetImplemented errors
- [ ] All tests use proper TypeScript types

## Self-verify

```bash
npm run test
# Tests should run but fail
grep -r "REQ-" tests/ | sort -u | wc -l
# Should show 14 unique requirement references
grep -r "NotYetImplemented" tests/ | grep -v "grep"
# Should return no results
```

## Note

Continue to Phase 2a verification, then Phase 3. Do not stop.