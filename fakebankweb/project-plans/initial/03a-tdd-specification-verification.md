# Phase 3a – Verification of TDD Specification (initial)

## Verification Steps

1. **Verify all test files exist**:
   ```bash
   ls -la src/lib/clients/__tests__/{SecurityClient,AccountsClient,ConsumerClient,CreditRatingClient,RiskAssessmentClient}.test.ts
   ls -la src/services/__tests__/{AuthService,CustomerService,ApplicationService,AuditService}.test.ts
   ls -la src/app/api/auth/__tests__/route.test.ts
   ls -la src/app/api/customers/__tests__/route.test.ts
   ls -la src/app/api/applications/__tests__/route.test.ts
   ls -la src/app/api/audit/__tests__/route.test.ts
   ls -la src/components/__tests__/{CustomerSearch,CreditApplication,RiskGauge,AuditTrail}.test.tsx
   ls -la tests/e2e/{auth,customer-search,credit-application,audit}.spec.ts
   ```

2. **Check all REQ tags are covered**:
   ```bash
   for req in $(seq -f "REQ-%03g" 1 15); do
     echo -n "$req: "
     grep -r "$req" src/**/__tests__ tests/e2e/ 2>/dev/null | wc -l
   done
   # All should have at least 1 reference
   ```

3. **Verify NO reverse tests exist**:
   ```bash
   ! grep -r "NotYetImplemented" src/**/__tests__ --include="*.test.ts" --include="*.test.tsx"
   ! grep -r "toThrow.*NotYetImplemented" src/**/__tests__ tests/e2e/
   ! grep -r "expect.*NotYetImplemented" src/**/__tests__ tests/e2e/
   ! grep -r "rejects.*NotYetImplemented" src/**/__tests__ tests/e2e/
   ! grep -r ".toThrow(" src/**/__tests__ tests/e2e/ | grep -i "notyet"
   ```

4. **Check comprehensive test coverage**:
   ```bash
   # Authentication tests
   grep -E "login|logout|token|jwt" src/services/__tests__/AuthService.test.ts
   grep -E "role|permission|authorize" src/services/__tests__/AuthService.test.ts
   
   # Customer search tests  
   grep -E "search.*name|search.*id|search.*card|search.*account" src/services/__tests__/CustomerService.test.ts
   grep -E "partial|debounce" src/components/__tests__/CustomerSearch.test.tsx
   
   # Credit application tests
   grep -E "loan|mortgage|auto|credit.*card" src/services/__tests__/ApplicationService.test.ts
   grep -E "draft|pending|submit" src/services/__tests__/ApplicationService.test.ts
   
   # Audit tests
   grep -E "log.*action|audit.*trail" src/services/__tests__/AuditService.test.ts
   ```

5. **Verify mocking is properly set up**:
   ```bash
   grep -r "vi.mock" src/**/__tests__ | grep -E "clients|services"
   grep -r "mockImplementation" src/**/__tests__
   grep -r "mockResolvedValue" src/**/__tests__
   ```

6. **Check E2E test scenarios**:
   ```bash
   grep -E "test\(|it\(" tests/e2e/auth.spec.ts | grep -E "login|logout"
   grep -E "test\(|it\(" tests/e2e/customer-search.spec.ts | grep -E "search|results"
   grep -E "test\(|it\(" tests/e2e/credit-application.spec.ts | grep -E "submit|approve|reject"
   grep -E "test\(|it\(" tests/e2e/audit.spec.ts | grep -E "log|view"
   ```

7. **Test TypeScript compilation**:
   ```bash
   npm run typecheck
   ```

8. **Run tests to verify they exist (will fail)**:
   ```bash
   npm run test -- --run 2>&1 | grep -E "Test Files|Tests" || true
   ```

9. **Check for skipped tests**:
   ```bash
   ! grep -r "\.skip\(" src/**/__tests__ tests/e2e/
   ! grep -r "\.only\(" src/**/__tests__ tests/e2e/
   ! grep -r "xit\(" src/**/__tests__ tests/e2e/
   ! grep -r "xdescribe\(" src/**/__tests__ tests/e2e/
   ```

10. **Verify role-based testing**:
    ```bash
    grep -r "CUSTOMER_SERVICE\|BRANCH_MANAGER\|SUPERVISOR\|INFORMATION" src/**/__tests__
    ```

11. **Check accessibility tests**:
    ```bash
    grep -r "aria\|role=\|keyboard\|screen.*reader" src/components/__tests__
    ```

12. **Verify all checklist items are marked complete**:
    ```bash
    ! grep -E "\[ \]" project-plans/initial/03-tdd-specification.md
    ```

## Outcome

If all verification steps pass, output:
✅ Phase 3 verification passed

Otherwise, list all failures:
❌ Phase 3 verification failed:
- [specific failure details]