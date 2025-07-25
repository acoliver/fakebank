# FakeBank Risk Assessment Service

A microservice for evaluating credit risk and providing risk assessments for loan applications in the FakeBank ecosystem.

⚠️ **IMPORTANT: This is a demonstration service for data lineage testing only. DO NOT use in production.**

## Overview

The Risk Assessment Service provides automated risk evaluation for various financial products including loans, credit cards, mortgages, and overdrafts. It integrates with the Credit Rating Service to provide comprehensive risk analysis based on credit history, financial behavior, and product-specific factors.

## Features

- **Multi-Product Risk Assessment**: Support for LOAN, CREDIT_CARD, MORTGAGE, and OVERDRAFT products
- **Real-time Risk Scoring**: Instant risk evaluation with scores from 0-100
- **Risk Level Classification**: Automatic categorization into LOW, MEDIUM, HIGH, and VERY_HIGH risk levels
- **Comprehensive Risk Factors**: Analysis of credit score, payment history, debt-to-income ratio, and more
- **JWT Authentication**: Secure integration with FakeBank Security Service
- **In-Memory Caching**: Performance optimization for frequently accessed assessments
- **Assessment History**: Track risk assessments over time for trend analysis
- **TypeScript Client Library**: Fully typed client for easy integration

## Architecture

### System Integration

```
┌─────────────────┐     ┌─────────────────┐
│    Security     │     │  Credit Rating  │
│    Service      │     │    Service      │
└────────┬────────┘     └────────┬────────┘
         │ JWT Auth              │ Credit Data
         └───────────┬───────────┘
                     │
            ┌────────▼────────┐
            │ Risk Assessment │
            │    Service      │
            │  (Port 3009)    │
            └────────┬────────┘
                     │
            ┌────────▼────────┐
            │  Applications   │
            │  (Web Portal)   │
            └─────────────────┘
```

### Internal Structure

```
src/
├── controllers/        # HTTP request handlers
├── services/          # Business logic
├── repositories/      # Data access layer
├── models/           # Database entities
├── middleware/       # Express middleware
├── utils/            # Utility functions
├── config/           # Configuration
└── client/           # TypeScript client library
```

## Quick Start

### Prerequisites

- Node.js 20.x or higher
- npm 9.x or higher
- Access to Security Service (for authentication)
- Access to Credit Rating Service (for credit data)

### Installation

```bash
# Clone the repository
git clone https://github.com/fakebank/riskassessment.git
cd riskassessment

# Install dependencies
npm install

# Copy environment configuration
cp .env.example .env

# Build the project
npm run build

# Start the service
npm start
```

### Docker Deployment

```bash
# Build the Docker image
docker build -t fakebank/riskassessment:latest .

# Run with Docker Compose
docker-compose up -d

# Check health
curl http://localhost:3009/health
```

## API Documentation

### Base URL

- Development: `http://localhost:3009`
- Docker: `http://riskassessment:3009`

### Endpoints

| Method | Endpoint | Description | Required Role |
|--------|----------|-------------|---------------|
| GET | `/health` | Health check | None |
| POST | `/api/v1/risk-assessments` | Create new assessment | Any authenticated |
| GET | `/api/v1/risk-assessments/:id` | Get assessment by ID | Any authenticated |
| GET | `/api/v1/risk-assessments/consumer/:consumerId/latest` | Get latest assessment | Any authenticated |
| GET | `/api/v1/risk-assessments/consumer/:consumerId/history` | Get assessment history | Any authenticated |

### Example Request

```bash
# Create a risk assessment
curl -X POST http://localhost:3009/api/v1/risk-assessments \
  -H "Authorization: Bearer <jwt-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "consumerId": "C-123-456-789",
    "productType": "LOAN"
  }'
```

### Example Response

```json
{
  "id": "RA-123-456-789",
  "consumerId": "C-123-456-789",
  "productType": "LOAN",
  "riskScore": 72,
  "riskLevel": "MEDIUM",
  "factors": {
    "creditScore": 680,
    "creditScoreWeight": 0.35,
    "paymentHistory": 0.85,
    "paymentHistoryWeight": 0.25,
    "creditUtilization": 0.45,
    "utilizationWeight": 0.20,
    "debtToIncomeRatio": 0.38,
    "dtiWeight": 0.15,
    "recentInquiries": 2,
    "inquiriesWeight": 0.05
  },
  "recommendations": [
    "Consider requesting additional collateral",
    "Verify employment and income documentation"
  ],
  "assessmentDate": "2024-01-15T10:30:00Z",
  "expiryDate": "2024-04-15T10:30:00Z",
  "createdBy": "manager1",
  "createdAt": "2024-01-15T10:30:00Z",
  "updatedAt": "2024-01-15T10:30:00Z"
}
```

## Risk Calculation Algorithm

The service uses a weighted scoring model:

1. **Credit Score (35% weight)**
   - Excellent (800-850): Low risk
   - Very Good (740-799): Low-Medium risk
   - Good (670-739): Medium risk
   - Fair (580-669): Medium-High risk
   - Poor (300-579): High risk

2. **Payment History (25% weight)**
   - On-time payment percentage
   - Recent delinquencies impact

3. **Credit Utilization (20% weight)**
   - Lower utilization = lower risk
   - Optimal range: 10-30%

4. **Debt-to-Income Ratio (15% weight)**
   - Lower DTI = lower risk
   - Critical threshold: 43%

5. **Recent Credit Inquiries (5% weight)**
   - More inquiries = higher risk
   - Counted within last 6 months

### Product-Specific Adjustments

- **MORTGAGE**: Higher weight on DTI and credit score
- **CREDIT_CARD**: Higher weight on utilization and payment history
- **OVERDRAFT**: Focus on account history and recent NSF events

## Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| NODE_ENV | development | Environment mode |
| PORT | 3009 | Service port |
| LOG_LEVEL | info | Logging level |
| DATABASE_URL | sqlite://risk-assessments.db | Database connection |
| SECURITY_SERVICE_URL | http://localhost:3001 | Security service URL |
| CREDITRATING_SERVICE_URL | http://localhost:3003 | Credit rating service URL |
| CACHE_TTL_SECONDS | 300 | Cache TTL (5 minutes) |
| MAX_CACHE_SIZE | 1000 | Maximum cached assessments |
| ASSESSMENT_VALIDITY_DAYS | 90 | Assessment validity period |

## Client Library

### Installation

```bash
npm install @fakebank/risk-assessment-client
```

### Usage

```typescript
import { RiskAssessmentClient } from '@fakebank/risk-assessment-client';

const client = new RiskAssessmentClient({
  baseUrl: 'http://localhost:3009',
  getToken: async () => 'your-jwt-token'
});

// Create assessment
const assessment = await client.createAssessment('C-123-456-789', 'LOAN');

// Get latest assessment
const latest = await client.getLatestAssessment('C-123-456-789');

// Get history
const history = await client.getAssessmentHistory('C-123-456-789', 90);
```

## Development

### Running Tests

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test file
npm test services/RiskCalculationService

# Run in watch mode
npm run test:watch
```

### Code Quality

```bash
# Linting
npm run lint

# Type checking
npm run typecheck

# Format code
npm run format
```

### Project Scripts

- `npm run dev` - Start in development mode with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm test` - Run test suite
- `npm run seed` - Generate test data

## Monitoring

### Health Check

```bash
curl http://localhost:3009/health
```

Response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00Z",
  "uptime": 3600,
  "dependencies": {
    "database": "connected",
    "securityService": "reachable",
    "creditRatingService": "reachable"
  }
}
```

### Metrics

Key metrics to monitor:
- Assessment creation rate
- Average risk scores by product type
- Cache hit ratio
- External service response times
- Error rates by endpoint

## Troubleshooting

### Common Issues

1. **"Unable to fetch credit data"**
   - Verify Credit Rating Service is running
   - Check CREDITRATING_SERVICE_URL configuration
   - Ensure consumer exists in Credit Rating Service

2. **"Authentication failed"**
   - Verify JWT token is valid
   - Check Security Service connectivity
   - Ensure token includes required role

3. **"Assessment expired"**
   - Assessments are valid for 90 days by default
   - Create a new assessment for current data

4. **Performance Issues**
   - Check cache configuration
   - Monitor external service latency
   - Review database query performance

### Debug Mode

Enable detailed logging:
```bash
LOG_LEVEL=debug npm run dev
```

## Security Considerations

⚠️ **This is a demo service with simplified security:**

- JWT validation is basic
- No rate limiting implemented
- Sensitive data is not encrypted
- Audit logging is minimal
- CORS allows all origins

**DO NOT use in production without proper security hardening**

## Contributing

This is a demo project, but contributions are welcome for:
- Bug fixes
- Test coverage improvements
- Documentation enhancements
- Performance optimizations

## License

MIT License - This is demonstration software only.

## Related Services

- [Security Service](../security/README.md) - Authentication and authorization
- [Credit Rating Service](../creditrating/README.md) - Credit scores and history
- [Accounts Service](../accounts/README.md) - Account management
- [FakeBank Web Portal](../fakebankweb/README.md) - User interface

---

For issues or questions, use the GitHub issue tracker.