# Security Microservice Implementation Plan

## Summary of Objectives

This project implements a lightweight, demo-quality authentication and authorization microservice for the FakeBank ecosystem. The service provides JWT-based authentication, user management, and role verification endpoints that other services can use to secure their APIs. The implementation prioritizes simplicity, type safety, and decoupled authorization patterns while remaining suitable for demonstration purposes.

## Key Requirements

- [REQ-001] RESTful JSON API with Express.js for authentication and user management
- [REQ-002] SQLite database with TypeORM for user data persistence
- [REQ-003] User data model: id, username, passwordHash, role, isActive, createdAt, updatedAt, lastLoginAt
- [REQ-004] Non-sequential user ID format: U-999-999-999 (letter prefix + random numbers)
- [REQ-005] JWT-based authentication with 1-hour token expiry for demo purposes
- [REQ-006] Four user roles: CUSTOMER_SERVICE, BRANCH_MANAGER, SUPERVISOR, INFORMATION
- [REQ-007] Password hashing with bcrypt (10 rounds)
- [REQ-008] Token verification endpoint for other services to validate requests
- [REQ-009] TypeScript client library (@fakebank/security-client) for service integration
- [REQ-010] Docker Compose setup with resource limits (256MB memory, 0.5 CPU)
- [REQ-011] OpenAPI/Swagger documentation
- [REQ-012] Winston logging with appropriate log levels (no password/token logging)
- [REQ-013] Rate limiting on login endpoint (5 attempts per minute per IP)
- [REQ-014] Health check endpoint for container orchestration
- [REQ-015] Seed data generation with demo users for each role
- [REQ-016] Vitest test suite with >90% coverage
- [REQ-017] Full TypeScript implementation following @docs/TYPESCRIPT_STANDARDS.md
- [REQ-018] Simple role-based system where each service defines its own permissions

## High-Level Design

```typescript
// Core entities
interface User {
  id: string;              // Format: U-999-999-999
  username: string;        // Unique, used for login
  passwordHash: string;    // bcrypt hashed
  role: 'CUSTOMER_SERVICE' | 'BRANCH_MANAGER' | 'SUPERVISOR' | 'INFORMATION';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
}

// JWT payload
interface TokenPayload {
  userId: string;
  username: string;
  role: string;
  iat: number;
  exp: number;
}

// API structure
/api/v1/health          GET     // Health check
/api/v1/auth/login      POST    // Authenticate and get token
/api/v1/auth/verify     POST    // Verify token and get user info
/api/v1/auth/refresh    POST    // Refresh token
/api/v1/users           GET     // List users (SUPERVISOR only)
/api/v1/users           POST    // Create user (SUPERVISOR only)
/api/v1/users/:id       GET     // Get user details
/api/v1/users/:id       PUT     // Update user (SUPERVISOR only)
/api/v1/users/:id       DELETE  // Deactivate user (SUPERVISOR only)

// Client library usage
import { SecurityClient, ROLES } from '@fakebank/security-client';
const client = new SecurityClient({
  baseUrl: 'http://localhost:3001'
});

// Login
const { token, user } = await client.login('username', 'password');

// Verify token (main use case for other services)
const verification = await client.verifyToken(token);
if (verification.valid) {
  // Use verification.user.role in service-specific permission logic
}
```

## Seed Data

The following demo users will be created on startup:
- `admin` / `Admin123!` (SUPERVISOR)
- `manager1` / `Manager123!` (BRANCH_MANAGER)
- `manager2` / `Manager123!` (BRANCH_MANAGER)
- `cs_agent1` / `Agent123!` (CUSTOMER_SERVICE)
- `cs_agent2` / `Agent123!` (CUSTOMER_SERVICE)
- `analyst1` / `Analyst123!` (INFORMATION)

## Restrictions & Constraints

- **Do NOT use** any type as function parameters or return types
- **Do NOT use** console.log directly; always use the Winston logger
- **Do NOT use** relative imports beyond one level; use path aliases
- **Do NOT use** synchronous file operations
- **Do NOT create** unnecessary files or documentation unless in the plan
- **Do NOT store** JWT secrets in code; use environment variables
- **Do NOT log** passwords, tokens, or password hashes
- **Do NOT include** service-specific permissions in the security service
- **Always use** explicit return types for all functions
- **Always use** access modifiers for class members
- **Always handle** unknown types in catch blocks properly
- **Always validate** request bodies with proper typing
- **Never return** password hashes in API responses
- **Limit** memory usage to 256MB per container
- **Enforce** rate limits: 5 login attempts per minute per IP
- **Follow** ESLint complexity rules: max 20 complexity, max 50 lines per function, max depth 4

## Performance Targets

- Login endpoint: <200ms (includes bcrypt verification)
- Token verification: <50ms
- User lookup: <50ms
- Container startup: <10 seconds including seed data
- Memory usage: <256MB under normal load
- SQLite query time: <10ms for indexed searches