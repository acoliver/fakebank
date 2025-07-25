# Phase 3a – Verification of TDD Specification (accounts)

## Verification Steps

1. **Check all test files exist**
   ```bash
   # Unit tests
   test -f test/unit/services/AccountService.test.ts || echo "❌ AccountService unit tests missing"
   test -f test/unit/services/ConsumerService.test.ts || echo "❌ ConsumerService unit tests missing"
   test -f test/unit/services/SecurityService.test.ts || echo "❌ SecurityService unit tests missing"
   test -f test/unit/utils/dateUtils.test.ts || echo "❌ dateUtils tests missing"
   test -f test/unit/utils/accountNumberGenerator.test.ts || echo "❌ accountNumberGenerator tests missing"
   test -f test/unit/middleware/auth.test.ts || echo "❌ auth middleware tests missing"
   test -f test/unit/controllers/AccountController.test.ts || echo "❌ AccountController tests missing"
   test -f test/unit/controllers/HealthController.test.ts || echo "❌ HealthController tests missing"
   
   # Integration tests
   test -f test/integration/routes/account.routes.test.ts || echo "❌ account routes integration tests missing"
   test -f test/integration/routes/health.routes.test.ts || echo "❌ health routes integration tests missing"
   test -f test/integration/database/account.repository.test.ts || echo "❌ account repository tests missing"
   test -f test/integration/database/snapshot.repository.test.ts || echo "❌ snapshot repository tests missing"
   test -f test/integration/services/account-consumer.integration.test.ts || echo "❌ account-consumer integration tests missing"
   
   # E2E tests
   test -f test/e2e/account-lifecycle.test.ts || echo "❌ account lifecycle e2e tests missing"
   test -f test/e2e/history-queries.test.ts || echo "❌ history queries e2e tests missing"
   test -f test/e2e/authorization.test.ts || echo "❌ authorization e2e tests missing"
   
   # Test utilities
   test -f test/fixtures/accounts.ts || echo "❌ account fixtures missing"
   test -f test/fixtures/snapshots.ts || echo "❌ snapshot fixtures missing"
   test -f test/fixtures/consumers.ts || echo "❌ consumer fixtures missing"
   test -f test/utils/testDatabase.ts || echo "❌ test database utilities missing"
   test -f test/utils/mockServices.ts || echo "❌ mock services missing"
   test -f test/utils/testHelpers.ts || echo "❌ test helpers missing"
   ```

2. **Verify NO reverse tests (checking for NotYetImplemented)**
   ```bash
   grep -r "NotYetImplemented" test --include="*.test.ts" && echo "❌ Found NotYetImplemented in tests" || echo "✓ No NotYetImplemented in tests"
   grep -r "toThrow.*NotYetImplemented" test --include="*.test.ts" && echo "❌ Found tests expecting NotYetImplemented" || echo "✓ No stub error expectations"
   grep -r "\.skip\(" test --include="*.test.ts" && echo "❌ Found skipped tests" || echo "✓ No skipped tests"
   grep -r "\.only\(" test --include="*.test.ts" && echo "❌ Found .only tests" || echo "✓ No .only tests"
   ```

3. **Check requirement coverage in tests**
   ```bash
   # List all unique REQ tags found in tests
   echo "Requirements covered in tests:"
   grep -r "REQ-" test --include="*.test.ts" | grep -oE "REQ-[0-9]{3}" | sort -u
   
   # Check specific critical requirements
   grep -r "REQ-001" test --include="*.test.ts" || echo "❌ REQ-001 (RESTful API) not covered"
   grep -r "REQ-004" test --include="*.test.ts" || echo "❌ REQ-004 (account numbers) not covered"
   grep -r "REQ-005" test --include="*.test.ts" || echo "❌ REQ-005 (monthly snapshots) not covered"
   grep -r "REQ-007" test --include="*.test.ts" || echo "❌ REQ-007 (consumer integration) not covered"
   grep -r "REQ-008" test --include="*.test.ts" || echo "❌ REQ-008 (security integration) not covered"
   grep -r "REQ-009" test --include="*.test.ts" || echo "❌ REQ-009 (role-based auth) not covered"
   grep -r "REQ-010" test --include="*.test.ts" || echo "❌ REQ-010 (account search) not covered"
   grep -r "REQ-021" test --include="*.test.ts" || echo "❌ REQ-021 (fast fail) not covered"
   ```

4. **Verify test patterns and assertions**
   ```bash
   # Check for expect/assert statements
   grep -r "expect\|assert" test --include="*.test.ts" | wc -l | xargs -I {} test {} -gt 100 || echo "❌ Insufficient test assertions"
   
   # Check for describe/it blocks
   grep -r "describe\|it(" test --include="*.test.ts" | wc -l | xargs -I {} test {} -gt 50 || echo "❌ Insufficient test cases"
   
   # Verify MSW usage for mocking
   grep -r "msw\|rest\.get\|rest\.post" test --include="*.ts" || echo "❌ MSW not configured for mocking"
   ```

5. **Check test coverage of key scenarios**
   ```bash
   # Account creation tests
   grep -r "create.*account\|new.*account" test --include="*.test.ts" -i || echo "❌ No account creation tests"
   
   # Account number format tests
   grep -r "credit.*card.*16\|checking.*10\|IRA-\|401K-" test --include="*.test.ts" || echo "❌ No account number format tests"
   
   # Monthly snapshot tests
   grep -r "snapshot\|statement.*date\|15th\|business.*day" test --include="*.test.ts" -i || echo "❌ No snapshot tests"
   
   # Authorization tests
   grep -r "CUSTOMER_SERVICE\|BRANCH_MANAGER\|SUPERVISOR" test --include="*.test.ts" || echo "❌ No role-based auth tests"
   
   # Date range tests
   grep -r "date.*range\|startDate\|endDate" test --include="*.test.ts" -i || echo "❌ No date range query tests"
   ```

6. **Verify TypeScript types in tests**
   ```bash
   ! grep -r ": any" test --include="*.test.ts" || echo "❌ Found 'any' types in tests"
   ! grep -r "as any" test --include="*.test.ts" || echo "❌ Found 'as any' assertions in tests"
   ```

7. **Check for proper test structure**
   ```bash
   # Verify beforeEach/afterEach for cleanup
   grep -r "beforeEach\|afterEach" test --include="*.test.ts" || echo "❌ No test setup/teardown found"
   
   # Check for test database setup
   grep -r "setupTestDatabase\|createTestDatabase" test --include="*.ts" || echo "❌ No test database setup found"
   ```

8. **Run TypeScript check on tests**
   ```bash
   npx tsc --noEmit -p . || echo "❌ TypeScript errors in tests"
   ```

9. **Count total test files**
   ```bash
   TEST_COUNT=$(find test -name "*.test.ts" | wc -l)
   test $TEST_COUNT -ge 15 || echo "❌ Expected at least 15 test files, found $TEST_COUNT"
   ```

## Outcome

If all verification steps pass without any ❌ errors:
```
✅ Phase 3 - TDD Specification completed successfully
```

Otherwise, list each failure found during verification.