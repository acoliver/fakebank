# FakeBank Customer Service Portal API Documentation

## Overview

The FakeBank Customer Service Portal provides a RESTful API for managing customer accounts, credit applications, and system security. All API endpoints require authentication except for health checks and login.

## Authentication

The API uses JWT (JSON Web Token) based authentication. Include the token in the Authorization header:

```
Authorization: Bearer <access_token>
```

## Base URL

```
http://localhost:3004/api
```

## Endpoints

### Authentication

#### POST /api/auth/login
Login to the system.

**Request Body:**
```json
{
  "username": "string",
  "password": "string"
}
```

**Response:**
```json
{
  "user": {
    "id": "string",
    "username": "string",
    "email": "string",
    "roles": [{
      "id": "string",
      "name": "CUSTOMER_SERVICE | BRANCH_MANAGER | SUPERVISOR | INFORMATION",
      "permissions": ["string"]
    }],
    "isActive": true
  },
  "token": {
    "accessToken": "string",
    "refreshToken": "string",
    "tokenType": "Bearer",
    "expiresIn": 3600
  }
}
```

#### POST /api/auth/logout
Logout from the system.

**Headers:**
- Authorization: Bearer <token>

**Response:** 204 No Content

#### POST /api/auth/refresh
Refresh access token.

**Headers:**
- Authorization: Bearer <refresh_token>

**Response:**
```json
{
  "token": {
    "accessToken": "string",
    "refreshToken": "string",
    "tokenType": "Bearer",
    "expiresIn": 3600
  }
}
```

### Customers

#### GET /api/customers/search
Search for customers.

**Query Parameters:**
- `query`: Search term
- `type`: Search type (name | email | phone | account | creditcard)
- `page`: Page number (default: 1)
- `limit`: Results per page (default: 20)

**Response:**
```json
{
  "data": [{
    "id": "string",
    "firstName": "string",
    "lastName": "string",
    "email": "string",
    "phone": "string",
    "address": {
      "street1": "string",
      "city": "string",
      "state": "string",
      "zipCode": "string"
    }
  }],
  "total": 100,
  "page": 1,
  "limit": 20,
  "totalPages": 5
}
```

#### GET /api/customers/:id
Get customer profile by ID.

**Response:**
```json
{
  "consumer": { /* Consumer object */ },
  "accounts": [ /* Array of Account objects */ ],
  "creditRating": { /* CreditRating object */ },
  "applications": [ /* Array of CreditApplication objects */ ]
}
```

### Credit Applications

#### GET /api/applications
List credit applications.

**Query Parameters:**
- `status`: Filter by status (DRAFT | PENDING | APPROVED | DECLINED | WITHDRAWN | REVIEW)
- `page`: Page number
- `limit`: Results per page

**Response:**
```json
{
  "data": [{
    "id": "string",
    "consumerId": "string",
    "productType": "PERSONAL_LOAN | MORTGAGE | AUTO_LOAN | CREDIT_CARD",
    "requestedAmount": 10000,
    "purpose": "string",
    "status": "string",
    "submittedDate": "2024-01-01T00:00:00Z"
  }],
  "total": 50,
  "page": 1,
  "limit": 20,
  "totalPages": 3
}
```

#### POST /api/applications
Create new credit application.

**Request Body:**
```json
{
  "consumerId": "string",
  "productType": "PERSONAL_LOAN | MORTGAGE | AUTO_LOAN | CREDIT_CARD",
  "requestedAmount": 10000,
  "purpose": "string",
  "term": 36
}
```

#### GET /api/applications/:id
Get application details.

**Response:**
```json
{
  "application": { /* CreditApplication object */ },
  "assessment": { /* RiskAssessment object */ }
}
```

#### POST /api/applications/:id/submit
Submit application for assessment.

**Response:**
```json
{
  "application": { /* Updated CreditApplication */ },
  "assessment": { /* New RiskAssessment */ }
}
```

#### POST /api/applications/:id/approve
Approve application (BRANCH_MANAGER, SUPERVISOR only).

**Request Body:**
```json
{
  "approvedAmount": 10000,
  "interestRate": 5.5,
  "term": 36,
  "conditions": ["string"]
}
```

#### POST /api/applications/:id/decline
Decline application (BRANCH_MANAGER, SUPERVISOR only).

**Request Body:**
```json
{
  "reason": "string"
}
```

### Audit Logs

#### GET /api/audit
Get audit logs (SUPERVISOR, INFORMATION only).

**Query Parameters:**
- `username`: Filter by username
- `action`: Filter by action
- `resource`: Filter by resource type
- `startDate`: Start date (ISO 8601)
- `endDate`: End date (ISO 8601)
- `page`: Page number
- `limit`: Results per page

**Response:**
```json
{
  "data": [{
    "id": "string",
    "userId": "string",
    "username": "string",
    "action": "string",
    "resource": "string",
    "resourceId": "string",
    "timestamp": "2024-01-01T00:00:00Z",
    "ipAddress": "string"
  }],
  "total": 1000,
  "page": 1,
  "limit": 20,
  "totalPages": 50
}
```

#### GET /api/audit/export
Export audit logs as CSV (INFORMATION only).

**Query Parameters:** Same as GET /api/audit

**Response:** CSV file download

### Health Check

#### GET /api/health
Check service health (no authentication required).

**Response:**
```json
{
  "status": "healthy",
  "service": "fakebankweb",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

## Error Responses

All endpoints may return the following error responses:

### 400 Bad Request
```json
{
  "error": "Invalid request",
  "details": { /* Validation errors */ }
}
```

### 401 Unauthorized
```json
{
  "error": "Authentication required"
}
```

### 403 Forbidden
```json
{
  "error": "Insufficient permissions"
}
```

### 404 Not Found
```json
{
  "error": "Resource not found"
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal server error"
}
```

## Rate Limiting

API requests are limited to:
- 100 requests per minute for authenticated users
- 10 requests per minute for unauthenticated endpoints

## CORS

The API supports CORS for the following origins:
- http://localhost:3000
- http://localhost:3004
- Production domain (when configured)