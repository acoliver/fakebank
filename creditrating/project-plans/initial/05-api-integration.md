# Phase 5 – API Integration (credit-rating-service)

## Goal

Complete the REST API implementation by connecting controllers to services, implementing authentication middleware, and ensuring the client library works correctly.

## Deliverables

### Controller Implementation
- `src/controllers/SearchController.ts` - Wire to ConsumerSearchService
- `src/controllers/CreditReportController.ts` - Wire to CreditReportService
- `src/controllers/HealthController.ts` - Implement health check

### Middleware Implementation
- `src/middleware/authMiddleware.ts` - JWT validation using security client
- `src/middleware/errorHandler.ts` - Global error handling with proper status codes

### Application Setup
- `src/app.ts` - Express app with all middleware and routes
- `src/routes.ts` - Route configuration with auth middleware
- `src/index.ts` - Server startup with database connection

### Client Library Implementation
- `src/client/CreditRatingClient.ts` - Full implementation with all methods
- `src/client/index.ts` - Proper exports
- `src/client/package.json` - Correct configuration for external usage

## API Endpoint Details

### POST /api/v1/search
```typescript
// Request
{
  firstName?: string;
  lastName?: string;
}

// Response
[
  {
    fullName: string;
    ssn: string;
  }
]
```

### POST /api/v1/credit-report/soft
```typescript
// Request
{
  ssn: string;
}

// Response
{
  creditScore: number;
  currentAccounts: Array<{
    accountNumber: string;
    type: string;
    creditor: string;
    status: string;
    balance: number;
    creditLimit?: number;
  }>;
  publicRecords: Array<{
    type: string;
    filedDate: string;
    amount?: number;
  }>;
}
```

### POST /api/v1/credit-report/hard
```typescript
// Request
{
  ssn: string;
}

// Response: Full CreditReport including all soft pull data plus:
- closedAccounts
- paymentHistory for each account
- inquiries
- employment history
```

## Authentication Flow

1. All endpoints except /health require Bearer token
2. Use security client to verify token
3. Check user role against allowed roles
4. INFORMATION role blocked from all credit operations
5. Add user info to request object for logging

## Client Library Pattern

Follow security service client pattern:
- Constructor takes config with baseUrl and optional timeout
- All methods return Promises
- Centralized error handling
- Pass auth token in headers
- Proper TypeScript types for all responses

## Checklist (implementer)

- [ ] Implement SearchController with proper request/response handling
- [ ] Implement CreditReportController for both soft and hard pulls
- [ ] Implement HealthController returning { status: 'healthy' }
- [ ] Implement auth middleware using security client
- [ ] Implement error handler with proper status codes
- [ ] Set up Express app with all middleware
- [ ] Configure routes with authentication
- [ ] Implement server startup in index.ts
- [ ] Complete CreditRatingClient implementation
- [ ] Test client library can be imported
- [ ] Ensure all integration tests pass
- [ ] Add proper CORS configuration

## Self-verify

```bash
# Start the server
npm start &
SERVER_PID=$!
sleep 5

# Test health endpoint
curl http://localhost:3002/api/v1/health || echo "Health check failed"

# Test that endpoints require auth
curl -X POST http://localhost:3002/api/v1/search -H "Content-Type: application/json" -d '{}' | grep -q "401\\|Unauthorized" || echo "Search endpoint not checking auth"

# Kill the server
kill $SERVER_PID

# Run all tests including integration
npm test

# Check client can be built
cd src/client && npm pack && cd ../..

# Verify TypeScript compilation
npx tsc --noEmit

# Check ESLint
npx eslint src --ext .ts
```