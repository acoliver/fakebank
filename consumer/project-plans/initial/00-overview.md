# Customer Microservice Implementation Plan

## Summary of Objectives

This project implements a lightweight, demo-quality RESTful microservice for managing banking customer data. The service provides CRUD operations for customer records, includes a TypeScript client library for integration with other services, and serves as the first component in a data lineage testing ecosystem. The implementation prioritizes resource efficiency, type safety, and realistic banking patterns while remaining simple enough for demonstration purposes.

## Key Requirements

- [REQ-001] RESTful JSON API with Express.js following banking industry patterns
- [REQ-002] SQLite database with TypeORM for data persistence and PostgreSQL migration path
- [REQ-003] Customer data model: firstName, lastName, email, phone, address, city, state, zip, ssn
- [REQ-004] Non-sequential customer ID format: A-999-999-999 (letter prefix + random numbers)
- [REQ-005] Soft delete by default with optional purge functionality
- [REQ-006] SSN search via POST endpoint only (never in URL/query params)
- [REQ-007] Basic authentication with viewer/editor roles using Bearer tokens
- [REQ-008] Maximum 100 records per search query with explicit error on broad queries
- [REQ-009] TypeScript client library for service integration
- [REQ-010] Docker Compose setup with resource limits (256-512MB memory, 0.5-1.0 CPU)
- [REQ-011] OpenAPI/Swagger documentation
- [REQ-012] Winston logging with appropriate log levels
- [REQ-013] Rate limiting to prevent accidental DoS
- [REQ-014] Health check endpoint for container orchestration
- [REQ-015] Seed data generation on startup
- [REQ-016] Vitest test suite with >90% coverage
- [REQ-017] Full TypeScript implementation following @docs/TYPESCRIPT_STANDARDS.md

## High-Level Design

```typescript
// Core entities
interface Customer {
  id: string;           // Format: A-999-999-999
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  ssn: string;          // Stored encrypted, returned masked
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

// API structure
/api/v1/health          GET
/api/v1/customers       GET, POST
/api/v1/customers/:id   GET, PUT, DELETE
/api/v1/customers/search POST  // For SSN search
/api/v1/customers/:id/purge DELETE  // Permanent deletion

// Client library usage
import { CustomerClient } from '@fakebank/customer-client';
const client = new CustomerClient({
  baseUrl: 'http://localhost:3000',
  apiKey: 'Bearer xxx'
});
const customer = await client.getCustomer('A-123-456-789');
```

## Restrictions & Constraints

- **Do NOT use** any type as function parameters or return types
- **Do NOT use** console.log directly; always use the Winston logger
- **Do NOT use** relative imports beyond one level; use path aliases
- **Do NOT use** synchronous file operations
- **Do NOT create** unnecessary files or documentation unless in the plan
- **Always use** explicit return types for all functions
- **Always use** access modifiers for class members
- **Always handle** unknown types in catch blocks properly
- **Never store** API keys or sensitive data in code
- **Never log** SSN values, even masked ones
- **Limit** memory usage to 512MB per container
- **Enforce** rate limits: 100 requests per minute per API key

## Performance Targets

- API response time: <100ms for single record operations
- Bulk operations: Process 100 records in <500ms
- Container startup: <10 seconds including seed data
- Memory usage: <256MB under normal load
- SQLite query time: <10ms for indexed searches