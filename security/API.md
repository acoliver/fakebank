# Security Service API Documentation

Base URL: `http://localhost:3001/api/v1`

## Authentication

The Security Service uses JWT Bearer tokens for authentication. Include the token in the Authorization header:

```
Authorization: Bearer <token>
```

## Endpoints

### Health Check

#### GET /health

Check if the service is running.

**Response**
```json
{
  "status": "healthy",
  "service": "security",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Authentication Endpoints

#### POST /auth/login

Authenticate a user and receive a JWT token.

**Rate Limit**: 5 requests per minute per IP

**Request Body**
```json
{
  "username": "string",
  "password": "string"
}
```

**Response**
- Status: 200 OK
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "U-123-456-789",
    "username": "admin",
    "role": "SUPERVISOR",
    "isActive": true,
    "lastLoginAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**Error Responses**
- Status: 401 Unauthorized
```json
{
  "error": "Invalid credentials"
}
```
- Status: 429 Too Many Requests
```json
{
  "error": "Too many login attempts, please try again later"
}
```

#### POST /auth/verify

Verify if a JWT token is valid.

**Request Body**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response**
- Status: 200 OK (Valid Token)
```json
{
  "valid": true,
  "user": {
    "id": "U-123-456-789",
    "username": "admin",
    "role": "SUPERVISOR",
    "isActive": true,
    "lastLoginAt": "2024-01-01T00:00:00.000Z"
  }
}
```

- Status: 200 OK (Invalid Token)
```json
{
  "valid": false,
  "error": "Token expired"
}
```

#### POST /auth/refresh

Refresh an existing JWT token.

**Request Body**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response**
- Status: 200 OK
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "U-123-456-789",
    "username": "admin",
    "role": "SUPERVISOR",
    "isActive": true,
    "lastLoginAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### User Management Endpoints

All user management endpoints require authentication.

#### GET /users

List all users. Requires SUPERVISOR role.

**Headers**
```
Authorization: Bearer <token>
```

**Response**
- Status: 200 OK
```json
[
  {
    "id": "U-123-456-789",
    "username": "admin",
    "role": "SUPERVISOR",
    "isActive": true,
    "lastLoginAt": "2024-01-01T00:00:00.000Z"
  },
  {
    "id": "U-987-654-321",
    "username": "manager1",
    "role": "BRANCH_MANAGER",
    "isActive": true,
    "lastLoginAt": null
  }
]
```

#### GET /users/:id

Get a specific user by ID.

**Headers**
```
Authorization: Bearer <token>
```

**Parameters**
- `id` - User ID in format U-999-999-999

**Response**
- Status: 200 OK
```json
{
  "id": "U-123-456-789",
  "username": "admin",
  "role": "SUPERVISOR",
  "isActive": true,
  "lastLoginAt": "2024-01-01T00:00:00.000Z"
}
```

**Error Responses**
- Status: 404 Not Found
```json
{
  "error": "User not found"
}
```

#### POST /users

Create a new user. Requires SUPERVISOR role.

**Headers**
```
Authorization: Bearer <token>
```

**Request Body**
```json
{
  "username": "newuser",
  "password": "SecurePass123!",
  "role": "CUSTOMER_SERVICE"
}
```

**Valid Roles**
- `CUSTOMER_SERVICE`
- `BRANCH_MANAGER`
- `SUPERVISOR`
- `INFORMATION`

**Response**
- Status: 201 Created
```json
{
  "id": "U-456-789-012",
  "username": "newuser",
  "role": "CUSTOMER_SERVICE",
  "isActive": true,
  "lastLoginAt": null
}
```

**Error Responses**
- Status: 409 Conflict
```json
{
  "error": "Username already exists"
}
```

#### PUT /users/:id

Update an existing user. Requires SUPERVISOR role.

**Headers**
```
Authorization: Bearer <token>
```

**Parameters**
- `id` - User ID in format U-999-999-999

**Request Body** (all fields optional)
```json
{
  "username": "updatedname",
  "password": "NewPass123!",
  "role": "BRANCH_MANAGER",
  "isActive": false
}
```

**Response**
- Status: 200 OK
```json
{
  "id": "U-123-456-789",
  "username": "updatedname",
  "role": "BRANCH_MANAGER",
  "isActive": false,
  "lastLoginAt": "2024-01-01T00:00:00.000Z"
}
```

#### DELETE /users/:id

Deactivate a user. Requires SUPERVISOR role.

**Headers**
```
Authorization: Bearer <token>
```

**Parameters**
- `id` - User ID in format U-999-999-999

**Response**
- Status: 204 No Content

## Error Response Format

All error responses follow this format:

```json
{
  "error": "Error message"
}
```

For validation errors:
```json
{
  "error": "Validation error",
  "details": [
    {
      "code": "invalid_type",
      "expected": "string",
      "received": "number",
      "path": ["username"],
      "message": "Expected string, received number"
    }
  ]
}
```

## Status Codes

- `200` - Success
- `201` - Created
- `204` - No Content
- `400` - Bad Request (validation error)
- `401` - Unauthorized (authentication required or failed)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `409` - Conflict (e.g., username already exists)
- `429` - Too Many Requests (rate limit exceeded)
- `500` - Internal Server Error

## Rate Limiting

The `/auth/login` endpoint is rate-limited to 5 requests per minute per IP address.

## Token Information

- **Type**: JWT (JSON Web Token)
- **Algorithm**: HS256
- **Expiry**: 1 hour
- **Claims**:
  - `userId`: User's unique ID
  - `username`: User's username
  - `role`: User's role
  - `iat`: Issued at timestamp
  - `exp`: Expiration timestamp