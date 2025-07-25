# Phase 1 – Remove Existing Auth (security)

**STOP: After completing all checklist items, you must wait for Phase 1a verification before proceeding.**

## Goal

Completely remove all existing authentication and authorization code from the consumer service, preparing for security service integration.

## Deliverables

1. **Remove auth middleware** – Delete `/src/middleware/auth.ts`
2. **Remove auth from routes** – Remove all `AuthMiddleware.authenticate()` calls from `/src/index.ts`
3. **Remove JWT dependencies** – Remove jsonwebtoken from package.json and all imports
4. **Remove auth configuration** – Remove JWT-related config from `/src/config/index.ts`
5. **Remove auth utilities** – Delete `/tests/utils/auth.ts` test helper
6. **Remove mock auth endpoint** – Remove the `/api/v1/auth/login` mock endpoint from `/src/index.ts`
7. **Temporarily disable auth in tests** – Comment out all auth-related test assertions (we'll update them in Phase 3)

## Checklist (implementer)

- [x] Deleted `/src/middleware/auth.ts`
- [x] Removed all `AuthMiddleware` imports and usage from `/src/index.ts`
- [x] Removed jsonwebtoken from package.json dependencies
- [x] Removed `AuthConfig` interface and auth section from `/src/config/index.ts`
- [x] Deleted `/tests/utils/auth.ts`
- [x] Removed mock `/api/v1/auth/login` endpoint
- [x] Commented out auth assertions in tests (with `// TODO: Re-enable after security integration`)
- [x] All remaining code compiles without type errors

## Self-verify

Run these commands to ensure phase completion:

```bash
# Ensure auth files are gone
test ! -f src/middleware/auth.ts || echo "ERROR: auth.ts still exists"
test ! -f tests/utils/auth.ts || echo "ERROR: test auth.ts still exists"

# Ensure no jsonwebtoken references
! grep -r "jsonwebtoken" src/ || echo "ERROR: jsonwebtoken still referenced"
! grep -r "AuthMiddleware" src/ || echo "ERROR: AuthMiddleware still referenced"

# Ensure code still compiles
npm run typecheck

# Ensure build works
npm run build
```

**STOP. Wait for Phase 1a verification.**