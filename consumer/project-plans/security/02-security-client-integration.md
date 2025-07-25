# Phase 2 – Security Client Integration (security)

**STOP: After completing all checklist items, you must wait for Phase 2a verification before proceeding.**

## Goal

Add security service client dependency and create new authentication middleware that integrates with the security service, including token caching and fast-fail behavior.

## Deliverables

1. **Add security client dependency** – Add @fakebank/security-client to package.json
2. **Update configuration** – Add security service URL to `/src/config/index.ts`
3. **Create token cache** – Implement simple in-memory cache at `/src/utils/tokenCache.ts`
4. **Create new auth middleware** – Implement `/src/middleware/securityAuth.ts` using security client
5. **Update environment files** – Add SECURITY_SERVICE_URL to .env.example

## Checklist (implementer)

- [x] Added @fakebank/security-client dependency to package.json
- [x] Added SecurityConfig interface to `/src/config/index.ts` with securityServiceUrl
- [x] Created `/src/utils/tokenCache.ts` with 5-minute TTL cache implementation
- [x] Created `/src/middleware/securityAuth.ts` with SecurityAuthMiddleware class
- [x] Added SECURITY_SERVICE_URL to .env.example
- [x] Middleware implements pass-through token verification
- [x] Middleware implements role-based permission checking
- [x] Middleware returns 503 on security service errors (fast fail)

## Self-verify

Run these commands to ensure phase completion:

```bash
# Check security client dependency
grep "@fakebank/security-client" package.json || echo "ERROR: Missing security client"

# Check new files exist
test -f src/utils/tokenCache.ts || echo "ERROR: tokenCache.ts missing"
test -f src/middleware/securityAuth.ts || echo "ERROR: securityAuth.ts missing"

# Check security service URL in config
grep -q "securityServiceUrl" src/config/index.ts || echo "ERROR: Missing security config"

# Check environment variable
grep -q "SECURITY_SERVICE_URL" .env.example || echo "ERROR: Missing env var"

# Ensure code compiles
npm run typecheck

# Run linter
npm run lint
```

**STOP. Wait for Phase 2a verification.**