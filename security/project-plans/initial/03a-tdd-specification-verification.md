# Phase 3a – Verification of TDD Specification (security)

## Verification Steps

1. Check all test files exist:
   ```bash
   ls -la tests/models/User.test.ts
   ls -la tests/controllers/{AuthController,UserController,HealthController}.test.ts
   ls -la tests/services/{AuthService,UserService,TokenService}.test.ts
   ls -la tests/middleware/{auth,errorHandler,rateLimiter}.test.ts
   ls -la tests/utils/{idGenerator,validators}.test.ts
   ls -la tests/client/SecurityClient.test.ts
   ls -la tests/integration/{auth,users}.test.ts
   ```

2. Verify NO tests reference NotYetImplementedError:
   ```bash
   grep -r "NotYetImplementedError\|NotYetImplemented\|throw.*Error.*stub\|\.toThrow" tests/ --include="*.test.ts" | grep -v "node_modules"
   ```
   Should return nothing

3. Check tests reference requirement tags:
   ```bash
   grep -r "REQ-" tests/ --include="*.test.ts" | cut -d: -f2 | sort -u
   ```
   Should show multiple REQ references

4. Verify all requirements are covered:
   ```bash
   for i in {001..018}; do echo -n "REQ-$i: "; grep -r "REQ-$i" tests/ --include="*.test.ts" | wc -l; done
   ```
   Each requirement should have at least one test

5. Check auth tests cover login, verify, refresh:
   ```bash
   grep -E "describe.*login|describe.*verify|describe.*refresh|it.*login|it.*verify|it.*refresh" tests/controllers/AuthController.test.ts
   ```

6. Verify password hashing tests:
   ```bash
   grep -E "bcrypt|hash|password.*hash|10.*rounds" tests/services/AuthService.test.ts
   ```

7. Check token expiry tests (1 hour):
   ```bash
   grep -E "3600|1.*hour|60.*min|expir" tests/services/TokenService.test.ts
   ```

8. Verify rate limiting tests (5 attempts per minute):
   ```bash
   grep -E "5.*attempt|5.*request|rate.*limit|per.*minute" tests/middleware/rateLimiter.test.ts
   ```

9. Check ID format tests:
   ```bash
   grep -E "U-[0-9]{3}-[0-9]{3}-[0-9]{3}|U-.*format" tests/utils/idGenerator.test.ts
   ```

10. Verify role-based access tests:
    ```bash
    grep -E "SUPERVISOR|BRANCH_MANAGER|CUSTOMER_SERVICE|INFORMATION|role.*check|permission" tests/middleware/auth.test.ts
    ```

11. Check no password logging tests:
    ```bash
    grep -E "password.*log|log.*password|should.*not.*log.*password" tests/ --include="*.test.ts"
    ```

12. Verify client library tests:
    ```bash
    grep -E "login|verifyToken|createUser|updateUser" tests/client/SecurityClient.test.ts | wc -l
    ```
    Should show at least 8 method tests

13. Run tests (they should fail - this is expected):
    ```bash
    npm test 2>&1 | grep -E "Test Files|Tests" | head -5
    ```

14. Check test file count:
    ```bash
    find tests -name "*.test.ts" | wc -l
    ```
    Should be at least 15

15. Verify mocking is set up:
    ```bash
    grep -r "vi\.mock\|vi\.fn\|mockImplementation" tests/ --include="*.test.ts" | wc -l
    ```
    Should show multiple mock setups

16. Check that all checklist items in Phase 3 are marked as completed:
    ```bash
    grep -c "\[x\]" project-plans/initial/03-tdd-specification.md
    ```
    Should output: 19

## Outcome

If all checks pass, output:
```
✅ Phase 3 TDD Specification verified successfully
```

If any check fails, output the specific failures:
```
❌ Phase 3 verification failed:
- [specific failure details]
```