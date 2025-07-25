# Phase 4a – Verification of Core Implementation (initial)

## Verification Steps

1. **Run all tests and verify they pass**:
   ```bash
   npm run test
   # All tests should pass
   ```

2. **Check code coverage**:
   ```bash
   npm run test -- --coverage --maxWorkers=2
   # Parse coverage report
   cat coverage/coverage-summary.json | grep -E '"lines":.*"pct":' | grep -E '(8[0-9]|9[0-9]|100)'
   ```

3. **Verify NO NotYetImplemented remains in source**:
   ```bash
   ! grep -r "NotYetImplemented" src/ --include="*.ts" --include="*.tsx" --exclude-dir="__tests__"
   ```

4. **Check service client implementations**:
   ```bash
   # Verify actual client imports
   grep -r "from '@fakebank/security-client'" src/lib/clients/SecurityClient.ts
   grep -r "from '@fakebank/accounts-client'" src/lib/clients/AccountsClient.ts
   grep -r "from '@fakebank/consumer-client'" src/lib/clients/ConsumerClient.ts
   grep -r "from '@fakebank/creditrating-client'" src/lib/clients/CreditRatingClient.ts
   grep -r "from '@fakebank/riskassessment-client'" src/lib/clients/RiskAssessmentClient.ts
   ```

5. **Test authentication flow**:
   ```bash
   # Check JWT handling
   grep -r "jsonwebtoken\|jwt-decode" src/services/AuthService.ts
   grep -r "Bearer" src/services/AuthService.ts
   grep -r "setToken\|clearToken" src/services/AuthService.ts
   ```

6. **Verify API routes exist and have auth**:
   ```bash
   ls -la src/app/api/auth/*/route.ts
   ls -la src/app/api/customers/*/route.ts
   ls -la src/app/api/applications/*/route.ts
   ls -la src/app/api/audit/*/route.ts
   
   # Check auth middleware usage
   grep -r "authenticate\|authorize" src/app/api/
   ```

7. **Check database setup**:
   ```bash
   # SQLite configuration
   grep -r "better-sqlite3\|sqlite3" package.json
   grep -r "CREATE TABLE.*audit" src/db/
   
   # Test database connection
   ls -la *.db 2>/dev/null || echo "DB will be created on first run"
   ```

8. **Verify environment configuration**:
   ```bash
   grep -r "process.env" src/lib/env.ts
   grep -r "SERVICE_URL" src/lib/env.ts
   diff .env.example .env 2>/dev/null || echo ".env needs to be created from .env.example"
   ```

9. **Test error handling**:
   ```bash
   grep -r "try.*catch" src/services/ | wc -l | grep -E "^[1-9]"
   grep -r "error instanceof Error" src/
   grep -r "logger.error" src/
   ```

10. **Check role-based access implementation**:
    ```bash
    grep -r "role.*CUSTOMER_SERVICE\|BRANCH_MANAGER\|SUPERVISOR" src/
    grep -r "hasPermission\|checkRole\|authorize" src/services/
    ```

11. **Verify TypeScript strict mode compliance**:
    ```bash
    npm run typecheck
    ! grep -r ": any" src/ --include="*.ts" --include="*.tsx" | grep -v "// eslint-disable"
    ```

12. **Test build succeeds**:
    ```bash
    npm run build
    ```

13. **Check all REQ implementations**:
    ```bash
    # REQ-001: Authentication
    grep -r "authenticate.*jwt\|login.*logout" src/services/AuthService.ts
    
    # REQ-002: Customer Search  
    grep -r "search.*customer.*partial" src/services/CustomerService.ts
    
    # REQ-004: Credit Applications
    grep -r "loan.*mortgage.*auto.*card" src/services/ApplicationService.ts
    
    # REQ-006: Audit Logging
    grep -r "INSERT.*audit\|log.*action" src/services/AuditService.ts
    ```

14. **Verify all checklist items are marked complete**:
    ```bash
    ! grep -E "\[ \]" project-plans/initial/04-core-implementation.md
    ```

## Outcome

If all verification steps pass, output:
✅ Phase 4 verification passed

Otherwise, list all failures:
❌ Phase 4 verification failed:
- [specific failure details]