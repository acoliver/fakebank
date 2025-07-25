# Phase 4 – Test Updates (security)

**STOP: After completing all checklist items, you must wait for Phase 4a verification before proceeding.**

## Goal

Update all tests to work with the security service integration. Unit tests will use mocks, integration tests will use the real security client with a test instance of the security service.

## Deliverables

1. **Create security client mock** – Mock implementation at `/tests/mocks/securityClient.ts`
2. **Update test setup** – Configure security service URL in `/tests/setup.ts`
3. **Re-enable auth tests** – Update all commented auth tests to use new security model
4. **Update integration tests** – Use real security client for E2E tests
5. **Update fixtures** – Create test users matching security service roles
6. **Fix role-based test assertions** – Update expectations for new role names

## Test User Mapping

For integration tests, use these security service default users:
- Read-only tests: `analyst1/Analyst123!` (INFORMATION role)
- Write tests: `cs_agent1/Agent123!` (CUSTOMER_SERVICE role)
- Manager tests: `manager1/Manager123!` (BRANCH_MANAGER role)
- Admin tests: `admin/Admin123!` (SUPERVISOR role)

## Checklist (implementer)

- [x] Created `/tests/mocks/securityClient.ts` with mock SecurityClient
- [x] Updated `/tests/setup.ts` to set SECURITY_SERVICE_URL=http://localhost:3001
- [x] Removed all `// TODO: Re-enable after security integration` comments
- [x] Updated auth test assertions to check for 401/403/503 appropriately
- [x] Updated integration tests to login via security service
- [x] Updated permission tests to use new roles (SUPERVISOR for purge, etc.)
- [x] All unit tests use mock security client
- [x] All integration tests use real security client

## Self-verify

Run these commands to ensure phase completion:

```bash
# Check mock exists
test -f tests/mocks/securityClient.ts || echo "ERROR: Mock security client missing"

# Check no TODO comments remain
! grep -r "TODO: Re-enable" tests/ || echo "ERROR: TODO comments still present"

# Check for security service URL in tests
grep -q "SECURITY_SERVICE_URL" tests/setup.ts || echo "ERROR: Security URL not configured"

# Check tests use new roles
grep -r "SUPERVISOR\|CUSTOMER_SERVICE" tests/ | wc -l | awk '{if($1>5) print "✓ Tests use new roles"; else print "ERROR: Tests not updated"}'

# Run unit tests
npm run test:unit

# Note: Integration tests require security service running
echo "NOTE: Run integration tests with security service at localhost:3001"
```

**STOP. Wait for Phase 4a verification.**