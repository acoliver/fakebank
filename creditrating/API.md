# Credit Rating Service API Documentation

## Base URL
```
http://localhost:3003/api/v1
```

## Authentication

All endpoints except `/health` require JWT authentication via Bearer token.

### Required Roles
- `CUSTOMER_SERVICE`
- `BRANCH_MANAGER`
- `SUPERVISOR`

### Authentication Header
```
Authorization: Bearer <jwt-token>
```

Tokens must be obtained from the FakeBank Security Service.

## Endpoints

### Health Check

#### GET /health
Service health status - no authentication required.

**Response**
```json
{
  "status": "healthy",
  "service": "credit-rating-service",
  "database": "connected",
  "timestamp": "2023-12-01T10:00:00.000Z"
}
```

**cURL Example**
```bash
curl http://localhost:3003/api/v1/health
```

---

### Consumer Search

#### POST /search
Search for consumers by first and/or last name. Returns masked SSNs.

**Request Body**
```json
{
  "firstName": "John",    // Optional
  "lastName": "Doe"       // Optional
}
```

**Response**
```json
{
  "results": [
    {
      "fullName": "John Doe",
      "ssn": "XXX-XX-1234"
    },
    {
      "fullName": "John Smith",
      "ssn": "XXX-XX-5678"
    }
  ]
}
```

**cURL Example**
```bash
curl -X POST http://localhost:3003/api/v1/search \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"firstName": "John", "lastName": "Doe"}'
```

---

### Soft Credit Pull

#### POST /credit-report/soft
Retrieve basic credit information without recording an inquiry.

**Request Body**
```json
{
  "ssn": "123-45-6789"
}
```

**Response**
```json
{
  "consumer": {
    "ssn": "123-45-6789",
    "firstName": "John",
    "lastName": "Doe",
    "dateOfBirth": "1980-01-01",
    "currentAddress": {
      "street": "123 Main St",
      "city": "Anytown",
      "state": "CA",
      "zipCode": "12345"
    }
  },
  "creditScore": 720,
  "currentAccounts": [
    {
      "accountNumber": "CC1234567890",
      "type": "CREDIT_CARD",
      "creditor": "Major Bank",
      "status": "OPEN",
      "balance": 2500,
      "creditLimit": 10000,
      "monthlyPayment": 125,
      "openDate": "2020-01-01"
    }
  ],
  "publicRecords": [
    {
      "type": "TAX_LIEN",
      "filingDate": "2021-01-01",
      "amount": 5000,
      "status": "SATISFIED"
    }
  ]
}
```

**cURL Example**
```bash
curl -X POST http://localhost:3003/api/v1/credit-report/soft \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ssn": "123-45-6789"}'
```

---

### Hard Credit Pull

#### POST /credit-report/hard
Retrieve comprehensive credit information. Records an inquiry with "FakeBank, hard pull, [date]".

**Request Body**
```json
{
  "ssn": "123-45-6789"
}
```

**Response**
Includes all soft pull data plus:
```json
{
  // ... all soft pull fields ...
  "closedAccounts": [
    {
      "accountNumber": "AUTO123456",
      "type": "AUTO_LOAN",
      "creditor": "Auto Finance Co",
      "status": "PAID_CLOSED",
      "balance": 0,
      "creditLimit": 25000,
      "openDate": "2018-01-01",
      "closeDate": "2023-01-01"
    }
  ],
  "inquiries": [
    {
      "creditor": "FakeBank",
      "type": "HARD",
      "date": "2023-12-01",
      "purpose": "hard pull"
    },
    {
      "creditor": "Credit Card Co",
      "type": "HARD",
      "date": "2023-06-01",
      "purpose": "credit application"
    }
  ],
  "employment": [
    {
      "employer": "Tech Corp",
      "position": "Software Engineer",
      "startDate": "2020-01-01",
      "endDate": null,
      "annualIncome": 95000
    }
  ]
}
```

**cURL Example**
```bash
curl -X POST http://localhost:3003/api/v1/credit-report/hard \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ssn": "123-45-6789"}'
```

---

## Error Responses

All errors follow this format:
```json
{
  "error": {
    "message": "Error description",
    "type": "ErrorType",
    "timestamp": "2023-12-01T10:00:00.000Z"
  }
}
```

### Error Types and Status Codes

| Status | Type | Description |
|--------|------|-------------|
| 400 | ValidationError | Invalid request data |
| 401 | AuthenticationError | Missing or invalid token |
| 403 | AuthorizationError | Insufficient permissions |
| 404 | NotFoundError | Consumer not found |
| 500 | InternalError | Server error |

### Common Error Scenarios

#### Missing Authentication
```json
{
  "error": {
    "message": "Missing or invalid authorization header",
    "type": "AuthenticationError",
    "timestamp": "2023-12-01T10:00:00.000Z"
  }
}
```

#### Invalid Role
```json
{
  "error": {
    "message": "User must have one of the following roles: CUSTOMER_SERVICE, BRANCH_MANAGER, SUPERVISOR",
    "type": "AuthorizationError",
    "timestamp": "2023-12-01T10:00:00.000Z"
  }
}
```

#### Consumer Not Found
```json
{
  "error": {
    "message": "Consumer not found with SSN: 999-99-9999",
    "type": "NotFoundError",
    "timestamp": "2023-12-01T10:00:00.000Z"
  }
}
```

## Rate Limits

No rate limits are enforced in this demonstration service.

## Data Types

### Account Types
- `CREDIT_CARD`
- `AUTO_LOAN`
- `MORTGAGE`
- `STUDENT_LOAN`
- `PERSONAL_LOAN`

### Account Status
- `OPEN`
- `CLOSED`
- `PAID_CLOSED`
- `CHARGE_OFF`
- `COLLECTION`

### Public Record Types
- `BANKRUPTCY_CHAPTER_7`
- `BANKRUPTCY_CHAPTER_13`
- `TAX_LIEN`
- `CIVIL_JUDGMENT`
- `COLLECTION`

### Inquiry Types
- `HARD` - Affects credit score
- `SOFT` - Does not affect credit score