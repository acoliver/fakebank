# FakeBank Customer Service

RESTful microservice for managing banking customer data with TypeScript, Express, and SQLite.

⚠️ **IMPORTANT: This is a demonstration service for data lineage testing only. DO NOT use in production.**

## Features

- RESTful JSON API following banking industry patterns
- Customer data management with CRUD operations
- Non-sequential customer ID format (A-999-999-999)
- Soft delete with optional purge functionality
- SSN encryption and masking (search via POST only)
- Bearer token authentication with viewer/editor roles
- Rate limiting (100 requests/minute per API key)
- TypeScript client library included
- Docker support with resource limits
- OpenAPI/Swagger documentation

## Quick Start

### Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Run tests
npm test

# Build the project
npm run build

# Start production server
npm start
```

### Docker

```bash
# Using Docker Compose
docker-compose up -d

# Check health
curl http://localhost:3000/api/v1/health
```

## API Documentation

Swagger UI available at: `http://localhost:3000/api/docs`

### Authentication

All API endpoints (except health check) require Bearer token authentication:

```bash
curl -H "Authorization: Bearer your-api-key" http://localhost:3000/api/v1/customers
```

### Endpoints

- `GET /api/v1/health` - Health check (no auth required)
- `GET /api/v1/customers` - List customers (viewer)
- `POST /api/v1/customers` - Create customer (editor)
- `GET /api/v1/customers/:id` - Get customer by ID (viewer)
- `PUT /api/v1/customers/:id` - Update customer (editor)
- `DELETE /api/v1/customers/:id` - Soft delete customer (editor)
- `DELETE /api/v1/customers/:id/purge` - Permanently delete customer (editor)
- `POST /api/v1/customers/search` - Search customers (viewer)

## TypeScript Client

```typescript
import { CustomerClient } from '@fakebank/customer-client';

const client = new CustomerClient({
  baseUrl: 'http://localhost:3000',
  apiKey: 'Bearer your-api-key'
});

// Create customer
const customer = await client.createCustomer({
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe@example.com',
  phone: '555-123-4567',
  address: '123 Main St',
  city: 'Anytown',
  state: 'CA',
  zip: '12345',
  ssn: '123-45-6789'
});

// Search by SSN (POST only)
const results = await client.searchCustomers({
  ssn: '123-45-6789'
});
```

## Configuration

Environment variables:

- `NODE_ENV` - Environment (development/production)
- `PORT` - Server port (default: 3000)
- `DATABASE_PATH` - SQLite database path (default: ./data/customers.db)
- `JWT_SECRET` - Secret for JWT tokens
- `JWT_EXPIRES_IN` - Token expiration (default: 24h)
- `LOG_LEVEL` - Winston log level (default: info)
- `RATE_LIMIT_WINDOW_MS` - Rate limit window in ms (default: 60000)
- `RATE_LIMIT_MAX` - Max requests per window (default: 100)
- `MAX_RECORDS_PER_QUERY` - Max records per search (default: 100)

## Customer Data Model

```typescript
interface Customer {
  id: string;           // Format: A-999-999-999
  firstName: string;
  lastName: string;
  email: string;        // Unique
  phone: string;
  address: string;
  city: string;
  state: string;        // 2 characters
  zip: string;
  ssn: string;          // Stored encrypted, returned masked (XXX-XX-1234)
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}
```

## Security

- SSN data is encrypted at rest using AES-256
- SSN search only allowed via POST (never in URL parameters)
- All SSNs are masked in responses (XXX-XX-1234)
- Rate limiting prevents abuse
- Bearer token authentication required
- Role-based access control (viewer/editor)

## Development

### Project Structure

```
src/
├── client/         # TypeScript client library
├── config/         # Configuration management
├── controllers/    # REST API controllers
├── middleware/     # Express middleware
├── models/         # TypeORM entities
├── services/       # Business logic
├── shared/         # Shared types
├── swagger/        # OpenAPI specification
├── types/          # TypeScript interfaces
└── utils/          # Utilities

tests/
├── unit/          # Unit tests
├── integration/   # Integration tests
└── e2e/           # End-to-end tests
```

### Testing

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test suite
npm test tests/unit/services/CustomerService.test.ts
```

### Code Quality

```bash
# Run linter
npm run lint

# Type check
npm run typecheck
```

## License

MIT