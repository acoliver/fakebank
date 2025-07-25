# Phase 3 – Route Protection (security)

**STOP: After completing all checklist items, you must wait for Phase 3a verification before proceeding.**

## Goal

Apply the new security authentication middleware to all routes with appropriate role-based access control, including special handling for SSN updates and purge operations.

## Deliverables

1. **Update routes in index.ts** – Apply SecurityAuthMiddleware to all customer endpoints
2. **Implement role-based permissions** – Configure proper access levels for each endpoint
3. **Add SSN update protection** – Modify CustomerService to reject SSN updates for non-SUPERVISOR
4. **Update controller error handling** – Handle new 503 errors appropriately
5. **Remove viewer/editor references** – Update code to use security service roles

## Route Permission Mapping

- **GET /health** – No auth required
- **GET /customers** – Any authenticated role
- **POST /customers** – CUSTOMER_SERVICE, BRANCH_MANAGER, SUPERVISOR
- **GET /customers/:id** – Any authenticated role
- **PUT /customers/:id** – CUSTOMER_SERVICE, BRANCH_MANAGER, SUPERVISOR (SSN changes require SUPERVISOR)
- **DELETE /customers/:id** – CUSTOMER_SERVICE, BRANCH_MANAGER, SUPERVISOR
- **DELETE /customers/:id/purge** – SUPERVISOR only
- **POST /customers/search** – Any authenticated role

## Checklist (implementer)

- [x] Imported SecurityAuthMiddleware in `/src/index.ts`
- [x] Applied auth middleware to all customer routes with correct permissions
- [x] Updated CustomerService.update() to check user role before allowing SSN changes
- [x] Removed all references to 'viewer' and 'editor' roles
- [x] Updated error messages to reflect new role names
- [x] Added user context to service method calls where needed
- [x] All routes properly protected with role-based access
- [x] Health endpoint remains unprotected

## Self-verify

Run these commands to ensure phase completion:

```bash
# Check middleware is imported
grep -q "SecurityAuthMiddleware" src/index.ts || echo "ERROR: SecurityAuthMiddleware not imported"

# Check routes are protected
grep -c "SecurityAuthMiddleware" src/index.ts | awk '{if($1>=7) print "✓ Found " $1 " protected routes"; else print "ERROR: Only " $1 " routes protected"}'

# Check for SUPERVISOR role on purge
grep -B2 -A2 "purge" src/index.ts | grep -q "SUPERVISOR" || echo "ERROR: Purge not restricted to SUPERVISOR"

# Check SSN protection in service
grep -q "SUPERVISOR" src/services/CustomerService.ts || echo "ERROR: SSN protection not implemented"

# Ensure no old role references
! grep -r "viewer\|editor" src/ --exclude-dir=node_modules || echo "ERROR: Old role names found"

# Type check
npm run typecheck

# Build check
npm run build
```

**STOP. Wait for Phase 3a verification.**