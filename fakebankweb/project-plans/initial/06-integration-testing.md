# Phase 6 – Integration & E2E Testing (initial)

## Goal

Complete the integration between all components, implement end-to-end tests, set up Docker deployment, and prepare for production release.

## Deliverables

- **src/middleware/authMiddleware.ts** - Next.js middleware for route protection
- **src/hooks/useAuth.ts** - Authentication hook with role checks
- **src/hooks/useAudit.ts** - Audit logging hook
- **src/hooks/useCustomer.ts** - Customer data fetching hook
- **src/hooks/useApplication.ts** - Application management hook
- **docker/Dockerfile** - Production-ready multi-stage build
- **docker/docker-compose.yml** - Full stack composition
- **docker/.dockerignore** - Optimized build context
- **tests/e2e/** - Complete E2E test suite
- **tests/integration/** - API integration tests
- **.github/workflows/ci.yml** - CI/CD pipeline
- **docs/API.md** - API documentation
- **docs/DEPLOYMENT.md** - Deployment guide
- **scripts/seed-demo-data.ts** - Demo data generation script
- **scripts/health-check.ts** - Service health verification

## Checklist (implementer)

- [ ] Implement Next.js middleware for route protection
- [ ] Create reusable hooks for common operations
- [ ] Set up complete E2E test suite with Playwright
- [ ] Write integration tests for all API routes
- [ ] Configure Docker multi-stage build
- [ ] Set up docker-compose for full stack
- [ ] Implement health check endpoints
- [ ] Create demo data seed script
- [ ] Add CI/CD workflow
- [ ] Write API documentation
- [ ] Create deployment guide
- [ ] Test full application flow end-to-end
- [ ] Verify all services integrate correctly
- [ ] Ensure proper error handling throughout
- [ ] Performance test key user journeys

## Self-verify

```bash
# Run E2E tests
npm run test:e2e

# Run integration tests
npm run test:integration

# Docker build succeeds
docker build -t fakebankweb:latest -f docker/Dockerfile .

# Docker compose runs
cd docker && docker-compose up -d && docker-compose ps

# Health checks pass
curl -f http://localhost:3000/api/health || exit 1

# All tests pass
npm run test

# Type checking passes
npm run typecheck

# Linting passes
npm run lint

# Production build succeeds
npm run build

# Check middleware protection
grep -r "middleware.*auth\|authorized" src/middleware/

# Verify hooks implementation
ls -la src/hooks/{useAuth,useAudit,useCustomer,useApplication}.ts

# Documentation exists
ls -la docs/{API,DEPLOYMENT}.md
```

## End note

Proceed to Phase 6a verification.