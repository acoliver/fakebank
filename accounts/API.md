# Accounts Microservice API Reference

## Overview

The Accounts Microservice provides a RESTful API for managing bank accounts with comprehensive support for multiple account types, transaction history, and role-based access control.

**Base URL**: `https://api.fakebank.com` (production) | `http://localhost:3002` (development)

**API Version**: v1

**Content Type**: `application/json`

## Authentication

All endpoints except health checks require JWT authentication:

```http
Authorization: Bearer <jwt-token>
```

JWT tokens must be obtained from the Security microservice and include:
- `userId`: Unique user identifier
- `consumerId`: Consumer ID (format: C-XXX-XXX-XXX)
- `role`: User role (TELLER, BRANCH_MANAGER, SUPERVISOR)
- `permissions`: Array of permission strings

## Rate Limiting

Default rate limits:
- **Anonymous**: 10 requests per minute
- **Authenticated**: 100 requests per minute
- **Per Consumer**: 50 requests per minute

Rate limit headers:
- `X-RateLimit-Limit`: Request limit
- `X-RateLimit-Remaining`: Remaining requests
- `X-RateLimit-Reset`: Reset timestamp

## Common Headers

### Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| Authorization | Yes* | Bearer token (*except health endpoints) |
| Content-Type | Yes | application/json |
| X-Correlation-ID | No | Request tracking ID |
| X-Consumer-ID | No | Override consumer context |

### Response Headers

| Header | Description |
|--------|-------------|
| X-Correlation-ID | Request tracking ID |
| X-Response-Time | Response time in ms |
| X-Request-ID | Unique request identifier |

## Endpoints

### Health Check Endpoints

#### GET /api/v1/health

Basic health check endpoint.

**Authorization**: None required

**Response**:
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Status Codes**:
- `200 OK`: Service is healthy
- `503 Service Unavailable`: Service is unhealthy

---

#### GET /api/v1/health/detailed

Detailed health check with dependency status.

**Authorization**: Required (any role)

**Response**:
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "database": {
    "status": "connected",
    "latency": 5
  },
  "memory": {
    "usage": "45%",
    "total": "1024MB",
    "free": "563MB"
  },
  "dependencies": {
    "consumer-service": {
      "status": "healthy",
      "latency": 23
    },
    "security-service": {
      "status": "healthy",
      "latency": 15
    }
  }
}
```

### Account Management Endpoints

#### GET /api/v1/accounts

List all accounts with pagination.

**Authorization**: TELLER, BRANCH_MANAGER, SUPERVISOR

**Query Parameters**:
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| page | integer | 1 | Page number |
| limit | integer | 20 | Items per page (max: 100) |
| sortBy | string | createdAt | Sort field |
| sortOrder | string | desc | Sort order (asc/desc) |

**Response**:
```json
{
  "data": [
    {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "consumerId": "C-123-456-789",
      "accountNumber": "1234567890",
      "accountType": "checking",
      "status": "active",
      "openedDate": "2024-01-01T00:00:00.000Z",
      "closedDate": null,
      "metadata": {
        "accountSubtype": "checking",
        "overdraftProtection": true,
        "minimumBalance": 100,
        "monthlyFee": 12
      },
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-15T10:30:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

---

#### POST /api/v1/accounts

Create a new account.

**Authorization**: BRANCH_MANAGER, SUPERVISOR

**Request Body**:
```json
{
  "consumerId": "C-123-456-789",
  "accountType": "credit",
  "metadata": {
    "issuer": "visa",
    "creditLimit": 5000,
    "apr": 18.99,
    "annualFee": 0,
    "rewardsProgram": "Cash Back",
    "expiryDate": "12/28",
    "cvv": "123"
  }
}
```

**Account Type Metadata Requirements**:

##### Credit Card
```json
{
  "issuer": "visa|mastercard|amex|discover",
  "creditLimit": 5000,
  "apr": 18.99,
  "annualFee": 0,
  "rewardsProgram": "Cash Back",
  "expiryDate": "12/28",
  "cvv": "123"
}
```

##### Checking/Savings
```json
{
  "accountSubtype": "checking|savings",
  "overdraftProtection": true,
  "minimumBalance": 100,
  "monthlyFee": 12
}
```

##### Investment (IRA/401k)
```json
{
  "accountSubtype": "ira|401k",
  "employer": "Acme Corp",
  "vestingSchedule": "4 years",
  "matchPercentage": 6
}
```

##### Mortgage
```json
{
  "propertyAddress": "123 Main St, City, ST 12345",
  "loanAmount": 250000,
  "interestRate": 4.5,
  "termMonths": 360,
  "escrowBalance": 5000
}
```

**Response**: `201 Created`
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "consumerId": "C-123-456-789",
  "accountNumber": "4532015112830366",
  "accountType": "credit",
  "status": "active",
  "openedDate": "2024-01-15T10:30:00.000Z",
  "closedDate": null,
  "metadata": {
    "issuer": "visa",
    "creditLimit": 5000,
    "apr": 18.99,
    "annualFee": 0,
    "rewardsProgram": "Cash Back",
    "expiryDate": "12/28",
    "cvv": "123"
  },
  "createdAt": "2024-01-15T10:30:00.000Z",
  "updatedAt": "2024-01-15T10:30:00.000Z"
}
```

---

#### POST /api/v1/accounts/search

Search accounts with filters.

**Authorization**: TELLER, BRANCH_MANAGER, SUPERVISOR

**Request Body**:
```json
{
  "consumerId": "C-123-456-789",
  "accountNumber": "1234567890",
  "accountType": "credit",
  "status": "active",
  "consumerName": "John Doe",
  "includeClosed": false,
  "page": 1,
  "limit": 20,
  "sortBy": "createdAt",
  "sortOrder": "desc"
}
```

**Search Parameters**:
| Field | Type | Description |
|-------|------|-------------|
| consumerId | string | Consumer ID filter |
| accountNumber | string | Account number filter |
| accountType | string | Account type filter |
| status | string | Status filter |
| consumerName | string | Consumer name search |
| includeClosed | boolean | Include closed accounts |

**Response**: Same as GET /api/v1/accounts

---

#### GET /api/v1/accounts/by-number/:number

Get account by account number.

**Authorization**: TELLER, BRANCH_MANAGER, SUPERVISOR

**URL Parameters**:
- `number`: Account number

**Response**:
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "consumerId": "C-123-456-789",
  "accountNumber": "1234567890",
  "accountType": "checking",
  "status": "active",
  "openedDate": "2024-01-01T00:00:00.000Z",
  "closedDate": null,
  "metadata": {
    "accountSubtype": "checking",
    "overdraftProtection": true,
    "minimumBalance": 100,
    "monthlyFee": 12
  },
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-15T10:30:00.000Z"
}
```

---

#### GET /api/v1/accounts/consumer/:consumerId

Get all accounts for a consumer.

**Authorization**: TELLER, BRANCH_MANAGER, SUPERVISOR

**URL Parameters**:
- `consumerId`: Consumer ID (format: C-XXX-XXX-XXX)

**Response**:
```json
[
  {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "consumerId": "C-123-456-789",
    "accountNumber": "1234567890",
    "accountType": "checking",
    "status": "active",
    "openedDate": "2024-01-01T00:00:00.000Z",
    "closedDate": null,
    "metadata": { ... },
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  },
  {
    "id": "456e7890-e89b-12d3-a456-426614174001",
    "consumerId": "C-123-456-789",
    "accountNumber": "4532015112830366",
    "accountType": "credit",
    "status": "active",
    "openedDate": "2024-01-01T00:00:00.000Z",
    "closedDate": null,
    "metadata": { ... },
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  }
]
```

---

#### GET /api/v1/accounts/:id

Get account by ID.

**Authorization**: TELLER, BRANCH_MANAGER, SUPERVISOR

**URL Parameters**:
- `id`: Account ID (UUID)

**Response**: Same as GET by account number

---

#### PUT /api/v1/accounts/:id

Update an account.

**Authorization**: BRANCH_MANAGER, SUPERVISOR

**URL Parameters**:
- `id`: Account ID (UUID)

**Request Body**:
```json
{
  "status": "suspended",
  "metadata": {
    "monthlyFee": 15,
    "overdraftProtection": false
  }
}
```

**Updatable Fields**:
- `status`: Account status (active, suspended, closed)
- `metadata`: Partial metadata updates (merged with existing)

**Response**: Updated account object

---

#### DELETE /api/v1/accounts/:id

Delete an account.

**Authorization**: SUPERVISOR only

**URL Parameters**:
- `id`: Account ID (UUID)

**Response**: `204 No Content`

---

#### GET /api/v1/accounts/:id/history

Get account history/snapshots.

**Authorization**: TELLER, BRANCH_MANAGER, SUPERVISOR

**URL Parameters**:
- `id`: Account ID (UUID)

**Query Parameters**:
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| startDate | ISO 8601 | 12 months ago | Start date |
| endDate | ISO 8601 | Current date | End date |
| limit | integer | 20 | Max records (max: 100) |

**Response**:
```json
[
  {
    "id": "789e0123-e89b-12d3-a456-426614174002",
    "accountId": "123e4567-e89b-12d3-a456-426614174000",
    "statementDate": "2024-01-15T00:00:00.000Z",
    "statementBalance": 1500.50,
    "paymentAmount": 50.00,
    "interestCharged": 25.50,
    "feesCharged": 0,
    "accountStatus": "active",
    "createdAt": "2024-01-15T00:00:00.000Z"
  },
  {
    "id": "890e1234-e89b-12d3-a456-426614174003",
    "accountId": "123e4567-e89b-12d3-a456-426614174000",
    "statementDate": "2023-12-15T00:00:00.000Z",
    "statementBalance": 1475.00,
    "paymentAmount": 50.00,
    "interestCharged": 24.75,
    "feesCharged": 0,
    "accountStatus": "active",
    "createdAt": "2023-12-15T00:00:00.000Z"
  }
]
```

## Error Responses

All errors follow a consistent format:

```json
{
  "error": "Error Type",
  "message": "Human-readable error message",
  "details": {
    "field": "fieldName",
    "reason": "Validation reason"
  }
}
```

### Error Codes

| Status Code | Error Type | Description |
|-------------|------------|-------------|
| 400 | Validation Error | Invalid request parameters |
| 401 | Unauthorized | Missing or invalid authentication |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Resource not found |
| 409 | Conflict | Resource already exists |
| 422 | Unprocessable Entity | Business logic validation failed |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Unexpected server error |
| 502 | Bad Gateway | External service error |
| 503 | Service Unavailable | Service temporarily unavailable |

### Common Error Examples

#### Validation Error
```json
{
  "error": "Validation Error",
  "message": "Invalid request parameters",
  "details": {
    "consumerId": "Must match pattern C-XXX-XXX-XXX",
    "creditLimit": "Must be a positive number"
  }
}
```

#### Not Found
```json
{
  "error": "Not Found",
  "message": "Account with id 123e4567-e89b-12d3-a456-426614174000 not found"
}
```

#### Forbidden
```json
{
  "error": "Forbidden",
  "message": "Insufficient permissions to perform this action",
  "details": {
    "requiredRole": "BRANCH_MANAGER",
    "currentRole": "TELLER"
  }
}
```

## Data Types

### Account Object

```typescript
interface Account {
  id: string;                    // UUID
  consumerId: string;            // Format: C-XXX-XXX-XXX
  accountNumber: string;         // Unique account number
  accountType: AccountType;      // Account type enum
  status: AccountStatus;         // Account status enum
  openedDate: string;           // ISO 8601 date
  closedDate: string | null;    // ISO 8601 date or null
  metadata: AccountMetadata;     // Type-specific metadata
  createdAt: string;            // ISO 8601 timestamp
  updatedAt: string;            // ISO 8601 timestamp
}
```

### Enums

```typescript
type AccountType = 'credit' | 'checking' | 'savings' | 'ira' | '401k' | 'mortgage';
type AccountStatus = 'active' | 'suspended' | 'closed';
type CardIssuer = 'visa' | 'mastercard' | 'amex' | 'discover';
```

### Account Number Formats

| Account Type | Format | Example |
|--------------|--------|---------|
| Credit Card | 16 digits (Luhn valid) | 4532015112830366 |
| Checking/Savings | 10 digits | 1234567890 |
| IRA | IRA-XXXXXX | IRA-123456 |
| 401k | 401K-XXXXX | 401K-12345 |
| Mortgage | MTG-XXXXXX | MTG-123456 |

## Webhooks

The Accounts service can emit webhooks for account events:

### Event Types

- `account.created`
- `account.updated`
- `account.closed`
- `account.suspended`
- `account.reactivated`

### Webhook Payload

```json
{
  "event": "account.created",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "data": {
    "accountId": "123e4567-e89b-12d3-a456-426614174000",
    "consumerId": "C-123-456-789",
    "accountType": "checking",
    "accountNumber": "1234567890"
  },
  "metadata": {
    "correlationId": "req-123",
    "userId": "user-456",
    "source": "api"
  }
}
```

## SDKs and Client Libraries

### TypeScript/JavaScript

```bash
npm install @fakebank/accounts-client
```

```typescript
import { AccountsClient } from '@fakebank/accounts-client';

const client = new AccountsClient({
  baseUrl: 'https://api.fakebank.com',
  token: 'your-jwt-token'
});

const accounts = await client.getAccounts();
```

### cURL Examples

#### Create Account
```bash
curl -X POST https://api.fakebank.com/api/v1/accounts \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "consumerId": "C-123-456-789",
    "accountType": "checking",
    "metadata": {
      "accountSubtype": "checking",
      "overdraftProtection": true
    }
  }'
```

#### Search Accounts
```bash
curl -X POST https://api.fakebank.com/api/v1/accounts/search \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "accountType": "credit",
    "status": "active",
    "limit": 50
  }'
```

## Best Practices

1. **Pagination**: Always use pagination for list endpoints
2. **Correlation IDs**: Include X-Correlation-ID header for request tracking
3. **Error Handling**: Implement exponential backoff for retries
4. **Rate Limiting**: Monitor rate limit headers and implement appropriate throttling
5. **Caching**: Cache account data appropriately (consider TTL based on account type)
6. **Security**: Never log sensitive data like account numbers or CVV codes

## Changelog

See [CHANGELOG.md](./CHANGELOG.md) for API version history and breaking changes.