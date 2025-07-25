# FakeBank Accounts Microservice

A high-performance, secure microservice for managing bank accounts in the FakeBank system. Built with TypeScript, Express.js, and SQLite, this service provides comprehensive account management capabilities with role-based access control, transaction history, and multi-account type support.

⚠️ **IMPORTANT: This is a demonstration service for data lineage testing only. DO NOT use in production.**

## Table of Contents

- [Features](#features)
- [Architecture Overview](#architecture-overview)
- [Quick Start](#quick-start)
- [API Documentation](#api-documentation)
- [Authentication & Authorization](#authentication--authorization)
- [Configuration](#configuration)
- [Development](#development)
- [Testing](#testing)
- [Deployment](#deployment)
- [Monitoring & Health Checks](#monitoring--health-checks)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

## Features

- **Multi-Account Type Support**: Credit cards, checking, savings, IRA, 401k, and mortgage accounts
- **Role-Based Access Control**: Teller, Branch Manager, and Supervisor roles with appropriate permissions
- **Transaction History**: Complete account snapshot history with monthly statements
- **Real-time Balance Tracking**: Accurate balance management with transaction history
- **Consumer Integration**: Seamless integration with the Consumer microservice
- **Security Integration**: JWT-based authentication via Security microservice
- **High Performance**: Optimized SQLite database with efficient indexing
- **Comprehensive API**: RESTful API with OpenAPI 3.0 documentation
- **TypeScript Client Library**: Fully typed client library for easy integration
- **Docker Support**: Production-ready Docker configuration with health checks
- **Seed Data Generator**: Realistic test data generation for development and testing

## Architecture Overview

### System Context

The Accounts microservice is part of the FakeBank microservices ecosystem:

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│                 │     │                 │     │                 │
│    Security     │     │    Consumer     │     │  Transactions   │
│   Microservice  │     │  Microservice   │     │  Microservice   │
│                 │     │                 │     │                 │
└────────┬────────┘     └────────┬────────┘     └────────┬────────┘
         │                       │                       │
         │   JWT Tokens          │  Consumer Data        │  Transaction Events
         │                       │                       │
         └───────────────────────┴───────────────────────┘
                                 │
                        ┌────────▼────────┐
                        │                 │
                        │    Accounts     │
                        │  Microservice   │
                        │                 │
                        └─────────────────┘
                                 │
                        ┌────────▼────────┐
                        │                 │
                        │  SQLite Database│
                        │                 │
                        └─────────────────┘
```

### Internal Architecture

```
src/
├── controllers/        # Request handlers
├── services/          # Business logic
├── models/            # Database entities
├── routes/            # API route definitions
├── middleware/        # Express middleware
├── utils/             # Utility functions
├── types/             # TypeScript type definitions
└── config/            # Configuration management
```

### Database Schema

The service uses SQLite with two main tables:

1. **accounts**: Core account information
   - id (UUID)
   - consumerId (Foreign key)
   - accountNumber (Unique)
   - accountType
   - status
   - metadata (JSON)
   - timestamps

2. **account_snapshots**: Historical account states
   - id (UUID)
   - accountId (Foreign key)
   - statementDate
   - balances
   - status
   - timestamps

## Quick Start

### Prerequisites

- Node.js 20.x or higher
- npm or yarn
- Docker (optional)
- Access to Consumer and Security microservices

### Installation

1. Clone the repository:
```bash
git clone https://github.com/fakebank/accounts.git
cd accounts
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. Initialize the database:
```bash
npm run build
npm start
```

5. Generate seed data (optional):
```bash
npm run seed
```

### Running with Docker

```bash
# Development
docker-compose up -d

# Production
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### Using the TypeScript Client

```typescript
import { AccountsClient } from '@fakebank/accounts-client';

const client = new AccountsClient({
  baseUrl: 'http://localhost:3002',
  token: 'your-jwt-token'
});

// Create an account
const account = await client.createAccount({
  consumerId: 'C-123-456-789',
  accountType: 'checking',
  metadata: {
    accountSubtype: 'checking',
    overdraftProtection: true
  }
});
```

## API Documentation

### Base URL

- Development: `http://localhost:3002`
- Production: `https://api.fakebank.com`

### API Endpoints

| Method | Endpoint | Description | Required Role |
|--------|----------|-------------|---------------|
| GET | `/api/v1/health` | Basic health check | None |
| GET | `/api/v1/health/detailed` | Detailed health check | Any authenticated |
| GET | `/api/v1/accounts` | List all accounts | TELLER+ |
| POST | `/api/v1/accounts` | Create new account | BRANCH_MANAGER+ |
| POST | `/api/v1/accounts/search` | Search accounts | TELLER+ |
| GET | `/api/v1/accounts/by-number/:number` | Get by account number | TELLER+ |
| GET | `/api/v1/accounts/consumer/:consumerId` | Get by consumer | TELLER+ |
| GET | `/api/v1/accounts/:id` | Get account by ID | TELLER+ |
| PUT | `/api/v1/accounts/:id` | Update account | BRANCH_MANAGER+ |
| DELETE | `/api/v1/accounts/:id` | Delete account | SUPERVISOR |
| GET | `/api/v1/accounts/:id/history` | Get account history | TELLER+ |

### Swagger Documentation

When running locally, visit `http://localhost:3002/api-docs` for interactive API documentation.

For detailed API documentation including request/response schemas, see [API.md](./API.md).

## Authentication & Authorization

### Authentication

The service uses JWT tokens issued by the Security microservice. Include the token in the Authorization header:

```
Authorization: Bearer <jwt-token>
```

### Authorization Roles

1. **TELLER**: Basic read access to accounts
2. **BRANCH_MANAGER**: Can create and update accounts
3. **SUPERVISOR**: Full access including account deletion

### Token Structure

Expected JWT payload:
```json
{
  "userId": "user-123",
  "consumerId": "C-123-456-789",
  "role": "BRANCH_MANAGER",
  "permissions": ["accounts:read", "accounts:write"]
}
```

## Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| NODE_ENV | development | Environment mode |
| PORT | 3002 | Service port |
| LOG_LEVEL | info | Logging level |
| DATABASE_PATH | ./data/accounts.db | SQLite database path |
| CONSUMER_SERVICE_URL | http://localhost:3001 | Consumer service URL |
| SECURITY_SERVICE_URL | http://localhost:3000 | Security service URL |
| ENABLE_SWAGGER | true | Enable Swagger docs |
| MAX_HISTORY_MONTHS | 24 | History retention period |
| STATEMENT_DAY | 15 | Monthly statement day |
| REQUEST_TIMEOUT | 30000 | Request timeout (ms) |
| MAX_RETRY_ATTEMPTS | 3 | External service retries |
| RETRY_DELAY_MS | 1000 | Retry delay (ms) |

### Account Types Configuration

Each account type has specific metadata requirements:

- **Credit**: issuer, creditLimit, apr, annualFee, expiryDate, cvv
- **Checking/Savings**: overdraftProtection, minimumBalance, monthlyFee
- **IRA/401k**: employer, vestingSchedule, matchPercentage
- **Mortgage**: propertyAddress, loanAmount, interestRate, termMonths

## Development

### Setup Development Environment

```bash
# Install dependencies
npm install

# Run in development mode with hot reload
npm run dev

# Run linting
npm run lint

# Format code
npm run format

# Type checking
npm run typecheck
```

### Project Structure

```
accounts/
├── src/                    # Source code
├── test/                   # Test files
├── client/                 # TypeScript client library
├── scripts/                # Utility scripts
├── docs/                   # Documentation
└── data/                   # SQLite database
```

For detailed development guidelines, see [CONTRIBUTING.md](./CONTRIBUTING.md).

## Testing

### Running Tests

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

### Test Structure

- **Unit Tests**: `test/unit/` - Test individual components
- **Integration Tests**: `test/integration/` - Test API endpoints
- **Test Fixtures**: `test/fixtures/` - Shared test data

## Deployment

### Docker Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed deployment instructions.

Quick deployment:
```bash
# Build production image
docker build -t fakebank/accounts:latest .

# Run with Docker Compose
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### Health Monitoring

The service provides health check endpoints:

- `/api/v1/health` - Basic health status
- `/api/v1/health/detailed` - Detailed health with dependencies

### Scaling Considerations

- The service is stateless and can be horizontally scaled
- SQLite database should be replaced with PostgreSQL for production scaling
- Use external caching (Redis) for frequently accessed data
- Implement database read replicas for high read loads

## Monitoring & Health Checks

### Logging

The service uses Winston for structured logging:

- Log files: `logs/combined.log` and `logs/error.log`
- Log levels: error, warn, info, debug
- Structured JSON format for log aggregation

### Metrics

Key metrics to monitor:

- Request rate and latency
- Database query performance
- Error rates by endpoint
- Account creation/update rates
- External service call success rates

### Alerts

Recommended alerts:

- High error rate (>5% of requests)
- Database connection failures
- External service timeouts
- Memory usage >80%
- Disk space <10%

## Troubleshooting

### Common Issues

1. **Database Connection Errors**
   - Check DATABASE_PATH exists and is writable
   - Verify file permissions
   - Check disk space

2. **Authentication Failures**
   - Verify Security service is accessible
   - Check JWT token expiration
   - Validate token format

3. **Consumer Service Integration**
   - Check CONSUMER_SERVICE_URL configuration
   - Verify network connectivity
   - Check consumer ID format

4. **Performance Issues**
   - Check database indexes
   - Monitor query execution time
   - Review N+1 query patterns

### Debug Mode

Enable debug logging:
```bash
LOG_LEVEL=debug npm run dev
```

### Support

For issues and questions:
- GitHub Issues: https://github.com/fakebank/accounts/issues
- Email: support@fakebank.com

## Contributing

We welcome contributions! Please see [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.

### Key areas for contribution:

- Additional account types
- Performance optimizations
- Security enhancements
- Documentation improvements
- Test coverage expansion

## License

This project is licensed under the MIT License - see the [LICENSE](./LICENSE) file for details.

---

## Related Documentation

- [API Reference](./API.md) - Detailed API documentation
- [Deployment Guide](./DEPLOYMENT.md) - Production deployment instructions
- [Integration Guide](./INTEGRATION.md) - Service integration patterns
- [Contributing Guide](./CONTRIBUTING.md) - Development guidelines
- [Changelog](./CHANGELOG.md) - Version history

## Quick Links

- **Repository**: https://github.com/fakebank/accounts
- **Issues**: https://github.com/fakebank/accounts/issues
- **Wiki**: https://github.com/fakebank/accounts/wiki
- **NPM Package**: https://www.npmjs.com/package/@fakebank/accounts-client