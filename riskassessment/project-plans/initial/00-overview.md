# Risk Assessment Service

## Summary of Objectives

The Risk Assessment Service evaluates credit risk for FakeBank customers applying for credit products (credit cards, personal loans, mortgages, auto loans). It combines external credit bureau data with internal bank relationship history to produce a risk score (1-5 scale) that helps loan officers make informed lending decisions. The service maintains a 90-day audit trail for compliance and provides product-specific risk calculations.

## Key Requirements

- [REQ-001] Integration with credit rating service to retrieve external credit reports
- [REQ-002] Integration with consumer service to validate customer identity
- [REQ-003] Integration with account service to analyze bank relationship history
- [REQ-004] Calculation of risk scores on 1-5 scale (1=very low risk, 5=very high risk)
- [REQ-005] 60% weight for external credit factors, 40% for bank relationship
- [REQ-006] Override rules for bankruptcy involving FakeBank or severe payment delinquency
- [REQ-007] Product-specific risk calculations for credit cards, loans, mortgages
- [REQ-008] 90-day audit trail persistence for all risk assessments
- [REQ-009] Role-based access control via security service integration
- [REQ-010] Real-time risk calculation with caching for performance
- [REQ-011] Comprehensive logging for data lineage tracking
- [REQ-012] RESTful API with TypeScript client library
- [REQ-013] Docker deployment with health checks
- [REQ-014] 90% test coverage requirement

## Pseudocode / High-Level Design

```typescript
// Risk calculation flow
async calculateRisk(consumerId: string, productType: ProductType) {
  // 1. Validate consumer exists
  const consumer = await consumerClient.getConsumer(consumerId);
  
  // 2. Pull credit report (soft inquiry)
  const creditReport = await creditRatingClient.pullSoftReport(consumer.ssn);
  
  // 3. Get bank relationship data
  const accounts = await accountClient.getConsumerAccounts(consumerId);
  const relationshipScore = calculateRelationshipScore(accounts);
  
  // 4. Calculate base risk score
  const creditScore = normalizeCredtScore(creditReport.creditScore); // 60%
  const bankScore = relationshipScore; // 40%
  const baseScore = (creditScore * 0.6) + (bankScore * 0.4);
  
  // 5. Apply override rules
  const finalScore = applyOverrides(baseScore, creditReport, accounts);
  
  // 6. Map to 1-5 scale
  const riskLevel = mapToRiskLevel(finalScore);
  
  // 7. Persist assessment
  return saveAssessment(consumerId, productType, riskLevel, factors);
}
```

## Restrictions & Constraints

- **DO NOT** use CommonJS - maintain ES modules throughout
- **DO NOT** use `any` type - follow strict TypeScript standards
- **DO NOT** disable ESLint rules or type checking
- **DO NOT** use relative imports beyond one level - use path aliases
- Follow all rules in `docs/TYPESCRIPT_STANDARDS.md`
- Maintain same architectural patterns as consumer/account services
- Use existing security middleware patterns
- All methods must have explicit return types
- All class members must have access modifiers
- Error messages must not expose sensitive data
- SSN data must be handled securely (never logged, masked in responses)

## Performance Targets

- Risk calculation response time < 500ms (excluding external API calls)
- Support concurrent assessment requests
- Cache credit reports for 5 minutes to reduce external API calls
- Database queries optimized with proper indices