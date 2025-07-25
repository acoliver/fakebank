# Phase 3a – Verification of TDD Specification (initial)

## Verification Steps

1. Check all test files exist:
   ```bash
   test_files=(
     "tests/unit/utils/idGenerator.test.ts"
     "tests/unit/utils/logger.test.ts"
     "tests/unit/services/CustomerService.test.ts"
     "tests/unit/middleware/auth.test.ts"
     "tests/unit/middleware/rateLimiter.test.ts"
     "tests/integration/api/customers.test.ts"
     "tests/integration/api/health.test.ts"
     "tests/integration/database/customer.test.ts"
     "tests/integration/client/CustomerClient.test.ts"
     "tests/e2e/customer-lifecycle.test.ts"
     "tests/fixtures/customers.ts"
     "tests/utils/testDb.ts"
   )
   for file in "${test_files[@]}"; do
     test -f "$file" || echo "❌ Missing test file: $file"
   done
   ```

2. Verify tests don't assert stub behavior:
   ```bash
   # Check for NotYetImplemented references
   grep -r "NotYetImplemented" tests --include="*.test.ts" && echo "❌ Tests reference NotYetImplemented" || echo "✅ No stub references"
   
   # Check for .toThrow with implementation-related errors
   grep -r "\.toThrow.*['\"].*[Nn]ot.*[Ii]mplement" tests --include="*.test.ts" && echo "❌ Tests assert stub errors"
   
   # Check for .skip or .only (tests should be complete)
   grep -r "\.skip\|\.only" tests --include="*.test.ts" && echo "❌ Found .skip or .only in tests"
   ```

3. Verify requirement coverage:
   ```bash
   # All requirements should be referenced in tests
   for req in REQ-001 REQ-002 REQ-003 REQ-004 REQ-005 REQ-006 REQ-007 REQ-008 REQ-009 REQ-010 REQ-011 REQ-012 REQ-013 REQ-014 REQ-015 REQ-016 REQ-017; do
     grep -r "$req" tests --include="*.test.ts" >/dev/null || echo "❌ $req not covered in tests"
   done
   ```

4. Check specific test scenarios:
   ```bash
   # Customer ID format tests
   grep -r "A-[0-9]{3}-[0-9]{3}-[0-9]{3}" tests --include="*.test.ts" || echo "❌ No customer ID format tests"
   
   # SSN POST-only search
   grep -r "POST.*search.*ssn" tests --include="*.test.ts" -i || echo "❌ No SSN POST search tests"
   
   # Soft delete tests
   grep -r "deletedAt\|soft.*delete" tests --include="*.test.ts" -i || echo "❌ No soft delete tests"
   
   # Rate limit tests
   grep -r "rate.*limit\|429" tests --include="*.test.ts" -i || echo "❌ No rate limiting tests"
   
   # Max 100 records test
   grep -r "100.*record\|limit.*100" tests --include="*.test.ts" -i || echo "❌ No max records tests"
   ```

5. Verify test quality:
   ```bash
   # Check for assertions (expect statements)
   assertion_count=$(grep -r "expect(" tests --include="*.test.ts" | wc -l)
   if [ "$assertion_count" -lt 50 ]; then
     echo "❌ Only $assertion_count assertions found, expected many more"
   fi
   
   # Check for describe/it blocks
   describe_count=$(grep -r "describe(" tests --include="*.test.ts" | wc -l)
   it_count=$(grep -r "it(" tests --include="*.test.ts" | wc -l)
   echo "Found $describe_count describe blocks and $it_count test cases"
   ```

6. Run code coverage analysis:
   ```bash
   # Generate coverage report (will show 0% until implementation)
   npm run test -- --coverage --run || true
   
   # Check if coverage report was generated
   test -f coverage/coverage-summary.json || echo "❌ Coverage report not generated"
   ```

7. Verify test standards:
   ```bash
   # ESLint on tests
   npx eslint tests --ext .ts || echo "❌ Test files have linting errors"
   
   # Check for proper imports
   grep -r "from ['\"]@" tests --include="*.test.ts" || echo "❌ Tests not using path aliases"
   ```

8. Verify all checklist items are marked complete:
   ```bash
   unchecked=$(grep -c '\[ \]' project-plans/initial/03-tdd-specification.md)
   if [ "$unchecked" -gt 0 ]; then
     echo "❌ Found $unchecked unchecked items in Phase 3"
   fi
   ```

## Outcome
If all checks pass, emit: ✅ Phase 3 verification complete
Otherwise, list all ❌ failures found above.