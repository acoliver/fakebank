# FakeBank Security Service

JWT-based authentication and authorization microservice for the FakeBank ecosystem.

⚠️ **IMPORTANT: This is a demonstration service for data lineage testing only. DO NOT use in production.**

## Overview

The Security Service provides:
- JWT token-based authentication
- User management with role-based access control
- Token verification endpoint for other services
- Rate-limited login endpoint
- TypeScript client library for easy integration

## Quick Start

### Using Docker

```bash
# Run with Docker Compose
docker-compose up -d

# Or run directly with Docker
docker run -p 3001:3001 \
  -e JWT_SECRET=your-secret-key-at-least-32-chars \
  -v $(pwd)/data:/app/data \
  fakebank/security:latest
```

### Development Setup

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Run in development mode
npm run dev

# Run tests
npm test

# Build for production
npm run build
npm start
```

## Default Users

The service creates the following seed users on startup:

| Username | Password | Role |
|----------|----------|------|
| admin | Admin123! | SUPERVISOR |
| manager1 | Manager123! | BRANCH_MANAGER |
| manager2 | Manager123! | BRANCH_MANAGER |
| cs_agent1 | Agent123! | CUSTOMER_SERVICE |
| cs_agent2 | Agent123! | CUSTOMER_SERVICE |
| analyst1 | Analyst123! | INFORMATION |

## API Endpoints

### Authentication

#### POST /api/v1/auth/login
Login with username and password.

```bash
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "Admin123!"}'
```

Response:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "U-123-456-789",
    "username": "admin",
    "role": "SUPERVISOR",
    "isActive": true,
    "lastLoginAt": "2024-01-01T00:00:00.000Z"
  }
}
```

#### POST /api/v1/auth/verify
Verify a JWT token.

```bash
curl -X POST http://localhost:3001/api/v1/auth/verify \
  -H "Content-Type: application/json" \
  -d '{"token": "eyJhbGciOiJIUzI1NiIs..."}'
```

#### POST /api/v1/auth/refresh
Refresh an existing token.

```bash
curl -X POST http://localhost:3001/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"token": "eyJhbGciOiJIUzI1NiIs..."}'
```

### User Management

All user management endpoints require authentication via Bearer token.

#### GET /api/v1/users
List all users (requires SUPERVISOR role).

```bash
curl http://localhost:3001/api/v1/users \
  -H "Authorization: Bearer <token>"
```

#### GET /api/v1/users/:id
Get a specific user.

```bash
curl http://localhost:3001/api/v1/users/U-123-456-789 \
  -H "Authorization: Bearer <token>"
```

#### POST /api/v1/users
Create a new user (requires SUPERVISOR role).

```bash
curl -X POST http://localhost:3001/api/v1/users \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "newuser",
    "password": "SecurePass123!",
    "role": "CUSTOMER_SERVICE"
  }'
```

#### PUT /api/v1/users/:id
Update a user (requires SUPERVISOR role).

```bash
curl -X PUT http://localhost:3001/api/v1/users/U-123-456-789 \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"role": "BRANCH_MANAGER"}'
```

#### DELETE /api/v1/users/:id
Deactivate a user (requires SUPERVISOR role).

```bash
curl -X DELETE http://localhost:3001/api/v1/users/U-123-456-789 \
  -H "Authorization: Bearer <token>"
```

### Health Check

#### GET /api/v1/health
Check service health.

```bash
curl http://localhost:3001/api/v1/health
```

## Client Library

Install the TypeScript client library:

```bash
npm install @fakebank/security-client
```

Usage example:

```typescript
import { SecurityClient } from '@fakebank/security-client';

const client = new SecurityClient({
  baseUrl: 'http://localhost:3001'
});

// Login
const { token, user } = await client.login('username', 'password');

// Verify token (main use case for other services)
const verification = await client.verifyToken(token);
if (verification.valid) {
  // Use verification.user.role for permission checks
}
```

## Configuration

See `.env.example` for all available configuration options.

Key environment variables:
- `JWT_SECRET` - Secret key for signing JWT tokens (minimum 32 characters)
- `JWT_EXPIRES_IN` - Token expiration time (default: 1h)
- `DATABASE_PATH` - SQLite database file path
- `BCRYPT_ROUNDS` - Password hashing rounds (default: 10)
- `RATE_LIMIT_MAX_REQUESTS` - Max login attempts per minute (default: 5)

## Security Features

- **Password Hashing**: Uses bcrypt with 10 rounds
- **Rate Limiting**: 5 login attempts per minute per IP
- **JWT Tokens**: 1-hour expiry for demo purposes
- **Role-Based Access**: Four roles with different permission levels
- **Secure Logging**: No passwords or tokens are logged

## Development

### Running Tests

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run in watch mode
npm test -- --watch
```

### Code Quality

```bash
# Type checking
npm run typecheck

# Linting
npm run lint

# Fix linting issues
npm run lint:fix
```

## Troubleshooting

### Common Issues

1. **"JWT_SECRET must be at least 32 characters"**
   - Set a longer JWT_SECRET in your .env file
   - Use `openssl rand -base64 32` to generate a secure secret

2. **"Too many login attempts"**
   - Wait 1 minute for the rate limit to reset
   - Check if your IP is being correctly detected

3. **"Database connection failed"**
   - Ensure the data directory exists and is writable
   - Check DATABASE_PATH in your configuration

4. **Container memory issues**
   - The service is limited to 256MB RAM
   - Check for memory leaks if hitting limits

### Debug Mode

Enable debug logging:

```bash
LOG_LEVEL=debug npm run dev
```

## Architecture

- **Framework**: Express.js with TypeScript
- **Database**: SQLite with TypeORM
- **Authentication**: JWT tokens
- **Password Hashing**: bcrypt
- **Validation**: Zod
- **Logging**: Winston
- **Testing**: Vitest

## License

MIT