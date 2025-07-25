# Security Service Implementation Plan

This directory contains the phased implementation plan for the FakeBank security microservice.

## Overview

The security service provides authentication and authorization for the FakeBank ecosystem using JWT tokens and role-based access control. Other services integrate by verifying tokens through the security service API.

## Implementation Phases

1. **Project Setup** - Initialize TypeScript project with dependencies and configuration
2. **Stub Scaffolding** - Create API structure with NotYetImplementedError stubs  
3. **TDD Specification** - Write comprehensive test suite for all functionality
4. **Core Implementation** - Implement all features to make tests pass
5. **Client Library, Docker & Docs** - Package client library and containerize service

## Key Design Decisions

- **Authentication**: JWT tokens with 1-hour expiry
- **Authorization**: Decoupled - each service defines its own permissions based on roles
- **Roles**: CUSTOMER_SERVICE, BRANCH_MANAGER, SUPERVISOR, INFORMATION
- **Storage**: SQLite with TypeORM for simplicity
- **Security**: bcrypt (10 rounds) for passwords, rate limiting on login
- **Client Library**: @fakebank/security-client for service integration

## Running the Plan

This plan is designed to be executed autonomously with claude-code using the `--dangerously-skip-permissions` flag:

```bash
# From the security directory
claude-code --dangerously-skip-permissions "Please execute the implementation plan in project-plans/initial/"
```

Each phase includes verification steps to ensure quality before proceeding to the next phase.

## Integration Pattern

Other services integrate by:
1. Installing @fakebank/security-client
2. Verifying tokens via the client library
3. Using the returned role for service-specific authorization decisions

Example:
```typescript
const securityClient = new SecurityClient({ baseUrl: 'http://security:3001' });
const verification = await securityClient.verifyToken(token);
if (verification.valid && hasPermission(verification.user.role, 'read')) {
  // Allow access
}
```