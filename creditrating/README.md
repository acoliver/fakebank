# FakeBank Credit Rating Service

A demonstration credit rating agency service that provides credit reports and scores for fictional consumers. This service is part of the FakeBank demonstration environment.

⚠️ **IMPORTANT: This is a demonstration service for data lineage testing only. DO NOT use in production.**

## Overview

The Credit Rating Service simulates a credit bureau API that provides:
- Consumer credit score lookups (300-850 FICO range)
- Soft credit pulls (no inquiry recorded)
- Hard credit pulls (inquiry recorded)
- Consumer search by name
- Comprehensive credit reports including accounts, public records, and employment history

## Quick Start

### Prerequisites
- Node.js 20+
- npm 9+
- SQLite3

### Installation

```bash
# Install dependencies
npm install

# Build the project
npm run build

# Seed test data (500 consumers)
npm run seed

# Start the service
npm start
```

The service will start on port 3003 by default.

### Using Docker

```bash
# Build the image
docker build -t fakebank-credit-rating .

# Run with docker-compose
docker-compose up
```

## Environment Variables

Create a `.env` file based on `.env.example`:

```env
PORT=3003
DATABASE_PATH=./credit-rating.db
SECURITY_SERVICE_URL=http://localhost:3001
NODE_ENV=development
LOG_LEVEL=info
CORS_ORIGIN=*
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status (no auth required)

### Consumer Search
- `POST /api/v1/search` - Search consumers by name

### Credit Reports
- `POST /api/v1/credit-report/soft` - Soft credit pull (no inquiry)
- `POST /api/v1/credit-report/hard` - Hard credit pull (records inquiry)

All endpoints except health check require JWT authentication with roles: CUSTOMER_SERVICE, BRANCH_MANAGER, or SUPERVISOR.

See [API.md](./API.md) for detailed documentation.

## Test Data

The service includes 500 pre-generated test consumers with realistic credit profiles:
- 10% poor credit (300-579)
- 20% fair credit (580-669)
- 40% good credit (670-739)
- 20% very good (740-799)
- 10% excellent (800-850)

Each consumer has:
- 3-15 credit accounts
- 0-10 years of credit history
- 1-3 employment records
- 0-3 public records (30% of consumers)

## Client Library

A TypeScript client library is available for easy integration:

```typescript
import { CreditRatingClient } from '@fakebank/credit-rating-client';

const client = new CreditRatingClient({
  baseUrl: 'http://localhost:3003',
  getAuthToken: async () => 'your-jwt-token'
});

// Search consumers
const results = await client.searchConsumers('John', 'Doe');

// Pull credit reports
const softReport = await client.pullSoftReport('123-45-6789');
const hardReport = await client.pullHardReport('123-45-6789');
```

See [src/client/README.md](./src/client/README.md) for client documentation.

## Development

```bash
# Run in development mode with hot reload
npm run dev

# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Type checking
npm run typecheck

# Linting
npm run lint
```

See [DEVELOPMENT.md](./DEVELOPMENT.md) for detailed development instructions.

## Architecture

- **Framework**: Express.js with TypeScript
- **Database**: SQLite with TypeORM
- **Authentication**: JWT tokens via FakeBank Security Service
- **Testing**: Vitest with >90% coverage
- **Logging**: Winston

## Credit Score Algorithm

The service implements a simplified FICO-like scoring model:
- **Payment History (35%)**: On-time payments boost score
- **Credit Utilization (30%)**: Lower utilization improves score
- **Length of Credit History (15%)**: Older accounts are beneficial
- **Credit Mix (10%)**: Variety of account types is positive
- **New Credit (10%)**: Recent inquiries temporarily lower score

Public records (bankruptcies, liens, etc.) significantly impact scores.

## License

MIT - This is demonstration software only.