# Phase 4 – Client Library & Integration (risk-assessment)

## Goal

Create a TypeScript client library for the Risk Assessment Service, add OpenAPI documentation, implement remaining integration points, and prepare for containerized deployment.

## Deliverables

### Client Library
- `src/client/index.ts` - Main client class
- `src/client/types.ts` - Client-specific types
- `src/client/RiskAssessmentClient.ts` - Full client implementation
- `client-package.json` - Separate package.json for @fakebank/risk-assessment-client

### API Documentation
- `src/swagger.ts` - OpenAPI specification
- `src/routes/docs.ts` - Swagger UI route

### Integration Enhancements
- `src/routes/index.ts` - Route configuration
- `src/routes/health.ts` - Health check endpoint
- `src/middleware/requestLogger.ts` - Request logging
- `src/middleware/rateLimiter.ts` - Rate limiting

### Deployment Configuration
- Complete `Dockerfile` with multi-stage build
- `docker-compose.yml` for local development
- `.env.example` with all required variables
- `README.md` with setup instructions

## Client Library Features

```typescript
export class RiskAssessmentClient {
  constructor(config: { baseUrl: string; getToken: () => Promise<string> })
  
  async createAssessment(consumerId: string, productType: ProductType): Promise<RiskAssessment>
  async getLatestAssessment(consumerId: string): Promise<RiskAssessment | null>
  async getAssessment(id: string): Promise<RiskAssessment>
  async getAssessmentHistory(consumerId: string, days?: number): Promise<RiskAssessment[]>
  async checkHealth(): Promise<{ status: string }>
}
```

## Checklist (implementer)

- [ ] Create client library with all methods
- [ ] Add retry logic and timeout handling
- [ ] Implement OpenAPI documentation
- [ ] Add Swagger UI endpoint
- [ ] Configure rate limiting (10 req/min for assessments)
- [ ] Add request ID tracking
- [ ] Update Dockerfile for production build
- [ ] Create docker-compose with all services
- [ ] Write comprehensive README

## Self-verify

```bash
# Build client library
cd src/client && npm run build
cd ../..

# Test Docker build
docker build -t risk-assessment .

# Run with docker-compose
docker-compose up -d

# Test health endpoint
curl http://localhost:3000/health

# Check Swagger UI
curl http://localhost:3000/api-docs
```

## Note

Continue to Phase 4a verification, then Phase 5. Do not stop.