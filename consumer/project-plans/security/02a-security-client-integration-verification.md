# Phase 2a – Verification of Security Client Integration (security)

## Verification Steps

1. **Verify security client dependency**:
   ```bash
   grep -q '"@fakebank/security-client"' package.json && echo "✅ Security client added" || echo "❌ Missing security client"
   node_modules/.bin/tsc --listFiles | grep -q "security-client" && echo "✅ Security client installed" || echo "❌ Security client not installed"
   ```

2. **Verify new files created**:
   ```bash
   test -f src/utils/tokenCache.ts && echo "✅ tokenCache.ts exists" || echo "❌ tokenCache.ts missing"
   test -f src/middleware/securityAuth.ts && echo "✅ securityAuth.ts exists" || echo "❌ securityAuth.ts missing"
   ```

3. **Verify token cache implementation**:
   ```bash
   # Check for TTL of 5 minutes (300000 ms)
   grep -E "(300000|5.*60.*1000|5.*min)" src/utils/tokenCache.ts && echo "✅ 5-minute TTL found" || echo "❌ TTL not set correctly"
   
   # Check for get/set methods
   grep -q "get(" src/utils/tokenCache.ts && echo "✅ Cache get method found" || echo "❌ Missing get method"
   grep -q "set(" src/utils/tokenCache.ts && echo "✅ Cache set method found" || echo "❌ Missing set method"
   ```

4. **Verify security auth middleware**:
   ```bash
   # Check for SecurityClient import
   grep -q "SecurityClient" src/middleware/securityAuth.ts && echo "✅ Uses SecurityClient" || echo "❌ Not using SecurityClient"
   
   # Check for verifyToken call
   grep -q "verifyToken" src/middleware/securityAuth.ts && echo "✅ Calls verifyToken" || echo "❌ Missing verifyToken"
   
   # Check for 503 on error
   grep -q "503" src/middleware/securityAuth.ts && echo "✅ Returns 503 on error" || echo "❌ Wrong error handling"
   
   # Check for role-based checks
   grep -E "(SUPERVISOR|INFORMATION|CUSTOMER_SERVICE|BRANCH_MANAGER)" src/middleware/securityAuth.ts && echo "✅ Role checks found" || echo "❌ Missing role checks"
   ```

5. **Verify configuration updates**:
   ```bash
   grep -q "securityServiceUrl" src/config/index.ts && echo "✅ Security URL in config" || echo "❌ Missing security config"
   grep -q "SECURITY_SERVICE_URL" src/config/index.ts && echo "✅ Env var mapped" || echo "❌ Env var not mapped"
   ```

6. **Verify environment setup**:
   ```bash
   grep -q "SECURITY_SERVICE_URL" .env.example && echo "✅ Env var documented" || echo "❌ Missing from .env.example"
   grep -q "localhost:3001" .env.example && echo "✅ Default URL provided" || echo "❌ No default URL"
   ```

7. **Verify TypeScript and linting**:
   ```bash
   npm run typecheck && echo "✅ TypeScript passes" || echo "❌ TypeScript errors"
   npm run lint && echo "✅ Linting passes" || echo "❌ Linting errors"
   ```

8. **Verify checklist completion**:
   ```bash
   grep -E "^\- \[x\]" project-plans/security/02-security-client-integration.md | wc -l | \
     awk '{if($1==8) print "✅ All 8 checklist items marked"; else print "❌ Only " $1 " of 8 items marked"}'
   ```

9. **Verify no backwards compatibility**:
   ```bash
   # Ensure no old auth references
   grep -r "jsonwebtoken\|AuthMiddleware" src/middleware/ && echo "❌ Old auth code found!" || echo "✅ No old auth code"
   ```

## Outcome

Run all verification steps. If any ❌ appears, the phase has failed and must be corrected.

If all checks show ✅, emit:
```
✅ Phase 2 verified: Security client successfully integrated
```