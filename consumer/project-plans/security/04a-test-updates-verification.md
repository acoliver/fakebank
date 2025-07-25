# Phase 4a – Verification of Test Updates (security)

## Verification Steps

1. **Verify security client mock**:
   ```bash
   test -f tests/mocks/securityClient.ts && echo "✅ Security client mock exists" || echo "❌ Mock file missing"
   
   # Check mock implements required methods
   grep -q "verifyToken" tests/mocks/securityClient.ts && echo "✅ Mock has verifyToken" || echo "❌ Missing verifyToken"
   grep -q "authenticate" tests/mocks/securityClient.ts && echo "✅ Mock has authenticate" || echo "❌ Missing authenticate"
   ```

2. **Verify test setup configuration**:
   ```bash
   grep -q "SECURITY_SERVICE_URL" tests/setup.ts && echo "✅ Security URL configured" || echo "❌ Security URL not set"
   grep -q "http://localhost:3001" tests/setup.ts && echo "✅ Using correct URL" || echo "❌ Wrong URL"
   ```

3. **Verify TODO comments removed**:
   ```bash
   # Should find no TODO comments about security
   if grep -r "TODO: Re-enable after security integration" tests/; then
     echo "❌ Found TODO comments that should be removed"
   else
     echo "✅ No security TODO comments found"
   fi
   ```

4. **Verify new role usage in tests**:
   ```bash
   # Count usage of new roles
   role_count=$(grep -r "SUPERVISOR\|CUSTOMER_SERVICE\|BRANCH_MANAGER\|INFORMATION" tests/ | wc -l)
   if [ $role_count -ge 10 ]; then
     echo "✅ Found $role_count uses of new roles"
   else
     echo "❌ Only $role_count uses of new roles (need at least 10)"
   fi
   
   # Check specific role tests
   grep -q "SUPERVISOR.*purge" tests/ && echo "✅ SUPERVISOR purge test found" || echo "❌ Missing SUPERVISOR purge test"
   grep -q "INFORMATION.*read" tests/ && echo "✅ INFORMATION read-only test found" || echo "❌ Missing INFORMATION test"
   ```

5. **Verify test user credentials**:
   ```bash
   # Check for security service test users
   grep -q "admin/Admin123!" tests/ && echo "✅ Admin user found" || echo "❌ Missing admin user"
   grep -q "cs_agent1/Agent123!" tests/ && echo "✅ CS agent user found" || echo "❌ Missing CS agent"
   grep -q "analyst1/Analyst123!" tests/ && echo "✅ Analyst user found" || echo "❌ Missing analyst"
   grep -q "manager1/Manager123!" tests/ && echo "✅ Manager user found" || echo "❌ Missing manager"
   ```

6. **Verify error handling tests**:
   ```bash
   # Check for 503 error tests
   grep -q "503" tests/ && echo "✅ Security unavailable (503) test found" || echo "❌ Missing 503 test"
   
   # Check for 401/403 distinction
   grep -q "401.*unauthenticated" tests/ && echo "✅ 401 test found" || echo "❌ Missing 401 test"
   grep -q "403.*permission" tests/ && echo "✅ 403 test found" || echo "❌ Missing 403 test"
   ```

7. **Verify unit vs integration test separation**:
   ```bash
   # Unit tests should use mock
   if grep -l "SecurityClient" tests/unit/*.test.ts 2>/dev/null | xargs grep -l "mock" | wc -l | grep -q "[1-9]"; then
     echo "✅ Unit tests use mocks"
   else
     echo "❌ Unit tests not using mocks"
   fi
   
   # Integration tests should NOT use mock path
   if grep -l "mocks/securityClient" tests/integration/*.test.ts 2>/dev/null | wc -l | grep -q "0"; then
     echo "✅ Integration tests don't use mocks"
   else
     echo "❌ Integration tests incorrectly using mocks"
   fi
   ```

8. **Run unit tests**:
   ```bash
   npm run test:unit && echo "✅ Unit tests pass" || echo "❌ Unit tests failing"
   ```

9. **Check checklist completion**:
   ```bash
   grep -E "^- \[x\]" project-plans/security/04-test-updates.md | wc -l | \
     awk '{if($1==8) print "✅ All 8 checklist items marked"; else print "❌ Only " $1 " of 8 items marked"}'
   ```

10. **Verify no old auth code in tests**:
    ```bash
    # Should not find old JWT references
    if grep -r "jsonwebtoken\|jwt\\.sign" tests/ --exclude-dir=node_modules; then
      echo "❌ Old JWT code still in tests"
    else
      echo "✅ No old JWT code in tests"
    fi
    ```

## Integration Test Note

Integration tests require the security service to be running at http://localhost:3001. To run integration tests:

```bash
# In security service directory
npm start

# In consumer directory
npm run test:integration
```

## Outcome

Run all verification steps. If any ❌ appears, the phase has failed and must be corrected.

If all checks show ✅, emit:
```
✅ Phase 4 verified: All tests updated for security service integration
```

Then emit:
```
🎉 Security integration plan complete! All phases verified.
```