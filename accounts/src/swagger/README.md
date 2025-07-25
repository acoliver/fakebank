# FakeBank Accounts API Documentation

This directory contains the OpenAPI/Swagger documentation for the FakeBank Accounts microservice.

## Overview

The API documentation is implemented using:
- **OpenAPI 3.0 Specification**: Comprehensive API definition in `swagger.json`
- **Swagger UI**: Interactive API documentation interface
- **TypeScript Configuration**: Swagger UI setup in `swaggerConfig.ts`

## Features

### Documented Endpoints

#### Health Endpoints
- `GET /api/v1/health` - Basic health check (no auth required)
- `GET /api/v1/health/detailed` - Detailed health check with database and memory info

#### Account Management Endpoints
- `GET /api/v1/accounts` - List all accounts with pagination
- `POST /api/v1/accounts` - Create new account (requires BRANCH_MANAGER or SUPERVISOR role)
- `POST /api/v1/accounts/search` - Search accounts with various criteria
- `GET /api/v1/accounts/by-number/:number` - Get account by account number
- `GET /api/v1/accounts/consumer/:consumerId` - Get all accounts for a consumer
- `GET /api/v1/accounts/:id` - Get account by ID
- `PUT /api/v1/accounts/:id` - Update account (requires BRANCH_MANAGER or SUPERVISOR role)
- `DELETE /api/v1/accounts/:id` - Delete account (requires SUPERVISOR role only)
- `GET /api/v1/accounts/:id/history` - Get account history with date filtering

### Documentation Features

1. **Authentication**
   - Bearer token authentication (JWT)
   - Role-based access control documentation
   - User roles: CUSTOMER_SERVICE, BRANCH_MANAGER, SUPERVISOR, INFORMATION

2. **Request/Response Schemas**
   - Detailed schema definitions for all data models
   - Account types: credit, checking, savings, ira, 401k, mortgage
   - Account metadata variations per account type
   - Validation rules and constraints

3. **Error Handling**
   - Standardized error response schemas
   - HTTP status codes: 400, 401, 403, 404, 409, 500, 501, 503
   - Detailed error messages and context

4. **Examples**
   - Sample requests for creating different account types
   - Response examples for all endpoints
   - Error response examples

## Accessing the Documentation

When the service is running, the Swagger UI is available at:
```
http://localhost:3001/api/docs
```

The raw OpenAPI specification can be accessed at:
```
http://localhost:3001/api/docs/swagger.json
```

## Configuration

The Swagger UI can be enabled/disabled using the environment variable:
```bash
ENABLE_SWAGGER=true  # Default: true
```

## Swagger UI Features

- **Try it out**: Test API endpoints directly from the documentation
- **Authentication**: Persist JWT tokens for authenticated requests
- **Request duration**: View response times for API calls
- **Filtering**: Search for specific endpoints
- **Models**: Explore data schemas and their relationships

## Development

To update the API documentation:

1. Edit `swagger.json` with your changes
2. The documentation will automatically update when the service restarts
3. Follow OpenAPI 3.0 specification guidelines

## Integration with Express

The Swagger documentation is integrated into the Express application via:
```typescript
import { configureSwagger } from './swagger/swaggerConfig';

// In app.ts
if (config.features.swagger) {
  configureSwagger(app);
}
```

The configuration includes:
- Custom styling and branding
- Persistence of authentication tokens
- Enhanced UI features
- Server URL configuration based on environment