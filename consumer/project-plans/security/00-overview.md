# Security Service Integration

## Summary of Objectives

Replace the consumer service's built-in JWT authentication with the centralized security service. This enables unified authentication across all FakeBank services and supports pass-through authentication where services can act on behalf of authenticated users. The integration will completely remove the existing auth implementation with no backwards compatibility.

## Key Requirements

- [REQ-001] **Complete Auth Replacement** – Remove all existing JWT auth code and rely solely on security service
- [REQ-002] **Pass-Through Authentication** – Accept and verify tokens from other services acting on behalf of users
- [REQ-003] **Role-Based Access Control** – Map security service roles to consumer service permissions:
  - `INFORMATION` → read-only access
  - `CUSTOMER_SERVICE` → can create/update customers (except SSN)
  - `BRANCH_MANAGER` → can create/update customers (except SSN)
  - `SUPERVISOR` → full access including SSN updates and purge operations
- [REQ-004] **Token Caching** – Cache token verification results for 5 minutes to reduce latency
- [REQ-005] **Fast Fail** – If security service is unavailable, immediately return 503 Service Unavailable
- [REQ-006] **Security Client Integration** – Use @fakebank/security-client for all auth operations
- [REQ-007] **Environment Configuration** – Security service URL configurable via SECURITY_SERVICE_URL env var
- [REQ-008] **Test Strategy** – Integration tests use real security client, unit tests use mocks

## Pseudocode / High-Level Design

```typescript
// New auth middleware using security client
class AuthMiddleware {
  private securityClient: SecurityClient;
  private cache: TokenCache; // 5-minute TTL
  
  async authenticate(requiredRole?: Role) {
    return async (req, res, next) => {
      const token = extractToken(req.headers.authorization);
      
      // Check cache first
      const cached = this.cache.get(token);
      if (cached) {
        req.user = cached;
        return checkPermission(req.user.role, requiredRole) ? next() : res.status(403);
      }
      
      // Verify with security service
      try {
        const result = await this.securityClient.verifyToken(token);
        if (result.valid) {
          this.cache.set(token, result.user, 5 * 60 * 1000); // 5 min
          req.user = result.user;
          return checkPermission(req.user.role, requiredRole) ? next() : res.status(403);
        }
        res.status(401).json({ error: 'Invalid token' });
      } catch (error) {
        // Fast fail if security service down
        res.status(503).json({ error: 'Authentication service unavailable' });
      }
    };
  }
}

// Permission mapping
function checkPermission(userRole: string, requiredAccess?: string): boolean {
  const roleHierarchy = {
    'INFORMATION': ['read'],
    'CUSTOMER_SERVICE': ['read', 'write'],
    'BRANCH_MANAGER': ['read', 'write'],
    'SUPERVISOR': ['read', 'write', 'purge', 'ssn_update']
  };
  
  return roleHierarchy[userRole]?.includes(requiredAccess) ?? false;
}
```

## Restrictions & Constraints

- **NO backwards compatibility** – Do not keep any existing auth code
- **NO migration period** – Rip and replace in one phase
- **NO fallback auth** – If security service is down, the consumer service cannot authenticate
- **Fast fail only** – No circuit breaker pattern, just immediate failure on security service errors
- **Simple SSN protection** – For non-SUPERVISOR roles, reject entire update request if SSN field is present
- **Use official client** – Must use @fakebank/security-client, not direct HTTP calls
- **Follow TypeScript standards** – Adhere to TYPESCRIPT_STANDARDS.md including path aliases

## Performance Targets

- Token verification cache hit rate > 80% in normal operation
- Cache memory usage < 10MB (assuming ~1000 active tokens)
- Security service call timeout: 5 seconds
- Failed auth response time < 100ms when security service is down