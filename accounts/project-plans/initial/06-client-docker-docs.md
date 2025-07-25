# Phase 6 – Client Library, Docker Setup, and Documentation (accounts)

## Goal

Create the TypeScript client library for easy integration with other services, finalize Docker configuration with proper health checks and resource limits, and generate comprehensive API documentation with Swagger/OpenAPI.

## Deliverables

### TypeScript Client Library
- `client/` directory structure:
  - `client/src/index.ts` - Main client export
  - `client/src/AccountsClient.ts` - Client implementation
  - `client/src/types.ts` - Shared types
  - `client/src/errors.ts` - Client-specific errors
  - `client/package.json` - Client package configuration
  - `client/tsconfig.json` - Client TypeScript config
  - `client/README.md` - Client usage documentation

### Client Implementation Features
- Full TypeScript types for all API operations
- Automatic token injection from SecurityClient
- Retry logic for transient failures
- Request/response interceptors
- Comprehensive error handling
- Support for all endpoints:
  - Account CRUD operations
  - Search functionality
  - History queries
  - Batch operations

### Docker Configuration
- Multi-stage Dockerfile:
  - Build stage with dependencies
  - Production stage with minimal image
  - Health check configuration
  - Non-root user setup
- docker-compose.yml updates:
  - Memory limits: 256-512MB
  - CPU limits: 0.5-1.0
  - Health check endpoint configuration
  - Environment variable setup
  - Network configuration for service communication

### OpenAPI/Swagger Documentation
- `src/swagger/` directory:
  - `swagger.json` - OpenAPI 3.0 specification
  - `swaggerConfig.ts` - Swagger UI configuration
- Documentation includes:
  - All endpoints with request/response schemas
  - Authentication requirements
  - Role-based access documentation
  - Example requests and responses
  - Error response schemas
- Swagger UI available at `/api/docs`

### Production Readiness
- Environment configuration:
  - `.env.example` with all required variables
  - Environment validation on startup
  - Configurable service URLs
- Logging configuration:
  - Log levels by environment
  - Structured JSON logging in production
  - Log rotation setup
- Startup checks:
  - Database connection verification
  - Consumer service availability check
  - Security service availability check

## Checklist (implementer)

- [ ] Create client directory structure
- [ ] Implement AccountsClient class with all methods
- [ ] Add TypeScript types matching server types
- [ ] Create client-specific error classes
- [ ] Add retry logic with exponential backoff
- [ ] Configure client package.json with build scripts
- [ ] Write client README with usage examples
- [ ] Update Dockerfile with multi-stage build
- [ ] Add health check to Dockerfile
- [ ] Configure docker-compose.yml with limits
- [ ] Generate OpenAPI specification
- [ ] Configure Swagger UI middleware
- [ ] Add API documentation for all endpoints
- [ ] Create .env.example file
- [ ] Add environment validation
- [ ] Configure production logging
- [ ] Add startup dependency checks

## Self-verify

```bash
# Build client library
cd client && npm install && npm run build
test -f dist/index.js || echo "Client build failed"
cd ..

# Test Docker build
docker build -t fakebank-accounts:latest .
docker run --rm fakebank-accounts:latest echo "Container runs"

# Check docker-compose configuration
grep -q "mem_limit" docker-compose.yml || echo "Memory limits not set"
grep -q "cpus" docker-compose.yml || echo "CPU limits not set"
grep -q "healthcheck" docker-compose.yml || echo "Health check not configured"

# Verify Swagger setup
grep -q "swagger" src/app.ts || echo "Swagger not configured"
test -f src/swagger/swagger.json || test -f src/swagger/swaggerConfig.ts || echo "Swagger files missing"

# Check environment configuration
test -f .env.example || echo ".env.example missing"
grep -q "CONSUMER_SERVICE_URL" .env.example || echo "Consumer service URL not in env example"
grep -q "SECURITY_SERVICE_URL" .env.example || echo "Security service URL not in env example"

# Run final build
npm run build
test -d dist || echo "Build output missing"

# Full test suite
npm test

# Coverage check
npm test -- --coverage
```

## Continue to Phase 7

After completing all checklist items and self-verification, proceed to Phase 7 - Seed Data Generator.