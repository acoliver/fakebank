# Phase 6a – Verification of Integration & E2E Testing (initial)

## Verification Steps

1. **Verify all deliverables exist**:
   ```bash
   ls -la src/middleware/authMiddleware.ts
   ls -la src/hooks/{useAuth,useAudit,useCustomer,useApplication}.ts
   ls -la docker/{Dockerfile,docker-compose.yml,.dockerignore}
   ls -la .github/workflows/ci.yml
   ls -la docs/{API,DEPLOYMENT}.md
   ls -la scripts/{seed-demo-data,health-check}.ts
   find tests/e2e -name "*.spec.ts" | wc -l | grep -E "^[4-9]"
   find tests/integration -name "*.test.ts" | wc -l | grep -E "^[4-9]"
   ```

2. **Test E2E suite execution**:
   ```bash
   npm run test:e2e -- --list
   # Should list all E2E tests
   
   # Run one E2E test to verify setup
   npm run test:e2e -- auth.spec.ts
   ```

3. **Check middleware implementation**:
   ```bash
   # Auth middleware protects routes
   grep -r "NextRequest.*NextResponse" src/middleware/authMiddleware.ts
   grep -r "jwt.*verify\|decode" src/middleware/authMiddleware.ts
   grep -r "matcher.*authenticated" src/middleware.ts
   ```

4. **Verify hooks implementation**:
   ```bash
   # Auth hook
   grep -r "useAuth.*role\|user\|logout" src/hooks/useAuth.ts
   
   # Audit hook
   grep -r "useAudit.*log\|track" src/hooks/useAudit.ts
   
   # Customer hook
   grep -r "useCustomer.*search\|profile" src/hooks/useCustomer.ts
   
   # Application hook
   grep -r "useApplication.*submit\|status" src/hooks/useApplication.ts
   ```

5. **Test Docker build**:
   ```bash
   # Multi-stage build
   grep -E "FROM.*AS.*builder" docker/Dockerfile
   grep -E "FROM.*AS.*runner" docker/Dockerfile
   
   # Security practices
   grep -E "USER nodejs\|USER node" docker/Dockerfile
   grep -E "HEALTHCHECK" docker/Dockerfile
   
   # Build succeeds
   docker build -t fakebankweb:test -f docker/Dockerfile .
   ```

6. **Verify docker-compose configuration**:
   ```bash
   # All services defined
   grep -E "fakebankweb:\|security:\|accounts:\|consumer:" docker/docker-compose.yml
   grep -E "creditrating:\|riskassessment:" docker/docker-compose.yml
   
   # Network configuration
   grep -E "fakebank-network" docker/docker-compose.yml
   
   # Environment variables
   grep -E "SECURITY_SERVICE_URL\|ACCOUNTS_SERVICE_URL" docker/docker-compose.yml
   ```

7. **Check health endpoint**:
   ```bash
   ls -la src/app/api/health/route.ts
   grep -r "status.*ok\|healthy" src/app/api/health/route.ts
   ```

8. **Test demo data script**:
   ```bash
   # Script is executable
   grep -r "seed.*data\|generate.*demo" scripts/seed-demo-data.ts
   
   # Uses service clients
   grep -r "SecurityClient\|ConsumerClient" scripts/seed-demo-data.ts
   ```

9. **Verify CI/CD pipeline**:
   ```bash
   # GitHub Actions workflow
   grep -E "on:.*push\|pull_request" .github/workflows/ci.yml
   grep -E "npm.*test\|npm.*build" .github/workflows/ci.yml
   grep -E "docker.*build" .github/workflows/ci.yml
   ```

10. **Check documentation completeness**:
    ```bash
    # API documentation
    grep -E "POST.*auth.*login" docs/API.md
    grep -E "GET.*customers.*search" docs/API.md
    grep -E "POST.*applications" docs/API.md
    
    # Deployment guide
    grep -E "Docker\|docker-compose" docs/DEPLOYMENT.md
    grep -E "Environment.*Variables" docs/DEPLOYMENT.md
    ```

11. **Run full test suite**:
    ```bash
    # All tests pass
    npm run test
    npm run test:integration
    
    # Coverage meets threshold
    npm run test -- --coverage --maxWorkers=2
    grep -E '"pct":(8[0-9]|9[0-9]|100)' coverage/coverage-summary.json
    ```

12. **Performance check**:
    ```bash
    # Bundle size analysis
    npm run build
    ls -lh .next/static/chunks/ | grep -E "app.*js$"
    ```

13. **Security validation**:
    ```bash
    # No hardcoded secrets
    ! grep -r "SECRET.*=.*['\"]" src/ --include="*.ts" --include="*.tsx"
    ! grep -r "PASSWORD.*=.*['\"]" src/ --include="*.ts" --include="*.tsx"
    
    # CSRF protection
    grep -r "csrf\|CSRF" src/
    ```

14. **Verify all checklist items are marked complete**:
    ```bash
    ! grep -E "\[ \]" project-plans/initial/06-integration-testing.md
    ```

## Outcome

If all verification steps pass, output:
✅ Phase 6 verification passed

Otherwise, list all failures:
❌ Phase 6 verification failed:
- [specific failure details]