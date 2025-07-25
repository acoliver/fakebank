# Phase 5a – Verification of Integration & Search Implementation (accounts)

## Verification Steps

1. **Check authentication middleware implementation**
   ```bash
   grep -r "NotYetImplemented" src/middleware/auth.ts && echo "❌ Auth middleware not implemented" || echo "✓ Auth middleware implemented"
   grep -q "Bearer" src/middleware/auth.ts || echo "❌ Bearer token extraction not implemented"
   grep -q "verifyToken" src/middleware/auth.ts || echo "❌ Token verification not implemented"
   grep -q "req.user" src/middleware/auth.ts || echo "❌ User context injection not implemented"
   ```

2. **Verify role-based access control**
   ```bash
   grep -q "CUSTOMER_SERVICE\|BRANCH_MANAGER\|SUPERVISOR\|INFORMATION" src/middleware/auth.ts || echo "❌ Role checking not implemented"
   grep -q "checkRole\|requireRole\|hasRole" src/middleware/auth.ts || echo "❌ Role validation functions not implemented"
   ```

3. **Check advanced search methods**
   ```bash
   grep -q "searchAccounts.*async" src/services/AccountService.ts || echo "❌ searchAccounts method not implemented"
   grep -q "getAccountByNumber.*async" src/services/AccountService.ts || echo "❌ getAccountByNumber method not implemented"
   grep -q "searchByConsumerName.*async" src/services/AccountService.ts || echo "❌ searchByConsumerName method not implemented"
   grep -q "getAccountsByType.*async" src/services/AccountService.ts || echo "❌ getAccountsByType method not implemented"
   grep -q "includeClosed" src/services/AccountService.ts || echo "❌ includeClosed parameter not handled"
   ```

4. **Verify all API routes are defined**
   ```bash
   # Count route definitions
   ROUTE_COUNT=$(grep -E "router\.(get|post|put|delete)" src/routes/account.routes.ts | wc -l)
   test $ROUTE_COUNT -ge 9 || echo "❌ Expected at least 9 routes, found $ROUTE_COUNT"
   
   # Check specific routes
   grep -q "GET.*\/accounts['\"]" src/routes/account.routes.ts || echo "❌ GET /accounts route missing"
   grep -q "POST.*\/accounts['\"]" src/routes/account.routes.ts || echo "❌ POST /accounts route missing"
   grep -q "\/accounts\/:id['\"]" src/routes/account.routes.ts || echo "❌ Account by ID routes missing"
   grep -q "\/accounts\/search" src/routes/account.routes.ts || echo "❌ Search route missing"
   grep -q "\/accounts\/by-number\/:number" src/routes/account.routes.ts || echo "❌ By account number route missing"
   grep -q "\/accounts\/consumer\/:consumerId" src/routes/account.routes.ts || echo "❌ By consumer ID route missing"
   grep -q "\/accounts\/:id\/history" src/routes/account.routes.ts || echo "❌ History route missing"
   ```

5. **Check authorization implementation in controllers**
   ```bash
   grep -q "role.*CUSTOMER_SERVICE" src/controllers/AccountController.ts || echo "❌ CUSTOMER_SERVICE role checks missing"
   grep -q "3.*month\|three.*month\|90.*day" src/controllers/AccountController.ts || echo "❌ 3-month history limit not implemented"
   grep -q "SUPERVISOR" src/controllers/AccountController.ts || echo "❌ SUPERVISOR role checks missing"
   ```

6. **Verify error handling middleware**
   ```bash
   grep -r "NotYetImplemented" src/middleware/errorHandler.ts && echo "❌ Error handler not implemented" || echo "✓ Error handler implemented"
   grep -q "status.*message\|error.*message" src/middleware/errorHandler.ts || echo "❌ Error response structure not implemented"
   grep -q "404\|401\|403\|500" src/middleware/errorHandler.ts || echo "❌ HTTP status codes not handled"
   ```

7. **Check service client enhancements**
   ```bash
   # Consumer service enhancements
   grep -q "batch\|Batch\|multiple" src/services/ConsumerService.ts || echo "❌ Batch consumer lookup not implemented"
   grep -q "404.*not found" src/services/ConsumerService.ts || echo "❌ 404 error handling not implemented"
   
   # Security service enhancements  
   grep -q "expir\|Expir" src/services/SecurityService.ts || echo "❌ Token expiry handling not implemented"
   grep -q "cache.*clear\|cache.*delete" src/services/SecurityService.ts || echo "❌ Cache invalidation not implemented"
   ```

8. **Run integration tests**
   ```bash
   npm test test/integration/routes/account.routes.test.ts || echo "❌ Account routes integration tests failing"
   npm test test/integration/routes/health.routes.test.ts || echo "❌ Health routes integration tests failing"
   npm test test/integration/services/account-consumer.integration.test.ts || echo "❌ Account-consumer integration tests failing"
   npm test test/unit/middleware/auth.test.ts || echo "❌ Auth middleware tests failing"
   ```

9. **Check input validation**
   ```bash
   grep -q "joi\|Joi\|validate" src/controllers/AccountController.ts || echo "❌ Input validation not implemented in controllers"
   grep -q "ValidationError\|validation error" src/middleware/errorHandler.ts || echo "❌ Validation error handling missing"
   ```

10. **Verify request logging**
    ```bash
    grep -r "NotYetImplemented" src/middleware/requestLogger.ts && echo "❌ Request logger not implemented" || echo "✓ Request logger implemented"
    grep -q "method.*url\|path.*method" src/middleware/requestLogger.ts || echo "❌ Request details not logged"
    ```

11. **Run all integration tests**
    ```bash
    npm test test/integration/ || echo "❌ Integration tests failing"
    ```

12. **Check TypeScript and linting**
    ```bash
    npm run typecheck || echo "❌ TypeScript errors found"
    npm run lint || echo "❌ ESLint errors found"
    ```

## Outcome

If all verification steps pass without any ❌ errors:
```
✅ Phase 5 - Integration & Search Implementation completed successfully
```

Otherwise, list each failure found during verification.