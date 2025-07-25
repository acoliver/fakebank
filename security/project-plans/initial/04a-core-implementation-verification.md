# Phase 4a – Verification of Core Implementation (security)

## Verification Steps

1. Run all tests and verify they pass:
   ```bash
   npm test
   ```
   All tests should pass

2. Check test coverage:
   ```bash
   npm run test:coverage
   cat coverage/coverage-summary.json | grep -E '"lines":{"total"|"pct"'
   ```
   Lines coverage should be ≥90%

3. Verify no NotYetImplementedError remains in implementation:
   ```bash
   grep -r "NotYetImplementedError" src/ --include="*.ts" | grep -v "class NotYetImplementedError" | grep -v "/errors.ts"
   ```
   Should return nothing

4. Check bcrypt is used with 10 rounds:
   ```bash
   grep -E "bcrypt.*10|rounds.*10|saltRounds.*10" src/services/AuthService.ts
   ```

5. Verify JWT expiry is 1 hour:
   ```bash
   grep -E "expiresIn.*3600|expiresIn.*1h|3600000" src/services/TokenService.ts
   ```

6. Check rate limiting configuration (5 per minute):
   ```bash
   grep -E "max.*5|limit.*5|window.*60|1.*min" src/middleware/rateLimiter.ts
   ```

7. Verify ID format implementation:
   ```bash
   node -e "console.log(require('./dist/utils/idGenerator').generateUserId())" | grep -E "^U-[0-9]{3}-[0-9]{3}-[0-9]{3}$"
   ```

8. Check JWT secret is from environment:
   ```bash
   grep -E "process\.env.*JWT|JWT_SECRET" src/config/index.ts
   ```

9. Verify seed data exists:
   ```bash
   grep -E "admin|Admin123!|manager1|cs_agent1|analyst1" src/ -r --include="*.ts"
   ```

10. Check no passwords in logs:
    ```bash
    grep -r "logger.*password\|log.*password" src/ --include="*.ts" | grep -v "passwordHash"
    ```
    Should show no password logging

11. Test actual API endpoints:
    ```bash
    # Start server in background
    npm run build && npm start &
    SERVER_PID=$!
    sleep 5
    
    # Test health endpoint
    curl -s http://localhost:3001/api/v1/health | grep -E "status.*ok"
    
    # Test login
    curl -s -X POST http://localhost:3001/api/v1/auth/login \
      -H "Content-Type: application/json" \
      -d '{"username":"admin","password":"Admin123!"}' | grep -E "token|user"
    
    # Clean up
    kill $SERVER_PID
    ```

12. Verify TypeORM is configured:
    ```bash
    grep -E "DataSource|Entity|Column|PrimaryColumn" src/models/User.ts
    ```

13. Check auth middleware extracts Bearer token:
    ```bash
    grep -E "Bearer|Authorization|bearer" src/middleware/auth.ts
    ```

14. Verify client library makes HTTP calls:
    ```bash
    grep -E "fetch|axios|http" src/client/SecurityClient.ts
    ```

15. Run linting and type checking:
    ```bash
    npm run lint
    npm run typecheck
    ```

16. Check that all checklist items in Phase 4 are marked as completed:
    ```bash
    grep -c "\[x\]" project-plans/initial/04-core-implementation.md
    ```
    Should output: 19

## Outcome

If all checks pass, output:
```
✅ Phase 4 Core Implementation verified successfully
```

If any check fails, output the specific failures:
```
❌ Phase 4 verification failed:
- [specific failure details]
```