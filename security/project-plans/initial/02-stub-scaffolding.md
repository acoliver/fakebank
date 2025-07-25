# Phase 2 – Stub Scaffolding (security)

## Goal

Create compile-able skeleton code with all classes, interfaces, and methods throwing `NotYetImplementedError` to establish the API structure.

## Deliverables

- `src/models/User.ts` - User entity with TypeORM decorators
- `src/controllers/AuthController.ts` - Authentication endpoints
- `src/controllers/UserController.ts` - User management endpoints  
- `src/controllers/HealthController.ts` - Health check endpoint
- `src/services/AuthService.ts` - Authentication business logic
- `src/services/UserService.ts` - User management business logic
- `src/services/TokenService.ts` - JWT token operations
- `src/middleware/auth.ts` - Authentication middleware
- `src/middleware/errorHandler.ts` - Global error handler
- `src/middleware/rateLimiter.ts` - Rate limiting for login
- `src/utils/errors.ts` - Custom error classes including NotYetImplementedError
- `src/utils/idGenerator.ts` - User ID generation (U-999-999-999)
- `src/utils/validators.ts` - Request validation helpers
- `src/types/index.ts` - Shared TypeScript interfaces
- `src/client/SecurityClient.ts` - Client library for other services
- `src/client/index.ts` - Client library exports
- Update `src/index.ts` - Wire up Express app with routes

## Checklist (implementer)

- [ ] Create NotYetImplementedError class in utils/errors.ts
- [ ] Create User model with all required fields
- [ ] Create AuthController with login, verify, refresh methods
- [ ] Create UserController with CRUD methods
- [ ] Create HealthController with health check method
- [ ] Create AuthService with authentication logic stubs
- [ ] Create UserService with user management stubs
- [ ] Create TokenService with JWT operation stubs
- [ ] Create auth middleware for route protection
- [ ] Create error handler middleware
- [ ] Create rate limiter middleware
- [ ] Create ID generator for U-999-999-999 format
- [ ] Create validators for request bodies
- [ ] Create type definitions for DTOs and interfaces
- [ ] Create SecurityClient class with all methods
- [ ] Update index.ts to set up Express with all routes
- [ ] Ensure all methods throw NotYetImplementedError
- [ ] Verify code compiles with npm run typecheck
- [ ] Verify linting passes with npm run lint

## Self-verify

```bash
npm run typecheck
npm run lint
grep -r "NotYetImplementedError" src/ | wc -l  # Should show many occurrences
```

## Implementation Notes

- All public methods must have explicit return types
- All class members must have access modifiers
- Use path aliases for all imports
- Follow the exact API structure from the overview
- SecurityClient should have methods: login, refresh, verifyToken, getUser, listUsers, createUser, updateUser, deactivateUser
- Include proper TypeScript interfaces for all DTOs