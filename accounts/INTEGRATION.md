# Accounts Microservice Integration Guide

This guide provides detailed instructions for integrating with the FakeBank Accounts Microservice, including service dependencies, client libraries, and common integration patterns.

## Table of Contents

- [Overview](#overview)
- [Service Dependencies](#service-dependencies)
- [Authentication & Authorization](#authentication--authorization)
- [Client Library Usage](#client-library-usage)
- [Integration Patterns](#integration-patterns)
- [Event-Driven Integration](#event-driven-integration)
- [Error Handling](#error-handling)
- [Testing Integration](#testing-integration)
- [Performance Considerations](#performance-considerations)
- [Security Best Practices](#security-best-practices)
- [Troubleshooting](#troubleshooting)

## Overview

The Accounts Microservice provides comprehensive account management capabilities for the FakeBank system. It integrates with:

- **Security Service**: For authentication and authorization
- **Consumer Service**: For customer information
- **Transaction Service**: Notifies about account changes
- **Notification Service**: Triggers account-related notifications

### Service Architecture

```
┌─────────────────────┐
│   API Gateway       │
└──────────┬──────────┘
           │
┌──────────▼──────────┐     ┌─────────────────┐
│  Accounts Service   │────▶│ Consumer Service │
└──────────┬──────────┘     └─────────────────┘
           │
           ├────────────────▶┌─────────────────┐
           │                 │ Security Service │
           │                 └─────────────────┘
           │
           └────────────────▶┌─────────────────┐
                            │   Event Bus      │
                            └─────────────────┘
```

## Service Dependencies

### Consumer Service Integration

The Accounts service validates consumer existence and retrieves consumer information.

#### Configuration
```env
CONSUMER_SERVICE_URL=http://consumer-service:3001
```

#### Integration Points

1. **Consumer Validation**:
   ```typescript
   // Before creating an account
   const consumer = await consumerService.getConsumer(consumerId);
   if (!consumer) {
     throw new ValidationError('Consumer not found');
   }
   ```

2. **Consumer Name Search**:
   ```typescript
   // Search accounts by consumer name
   const consumerIds = await consumerService.searchByName(name);
   const accounts = await accountService.getByConsumerIds(consumerIds);
   ```

### Security Service Integration

All requests require JWT authentication from the Security service.

#### Configuration
```env
SECURITY_SERVICE_URL=http://security-service:3000
```

#### Token Validation
```typescript
// Middleware validates tokens
const payload = await securityService.validateToken(token);
// payload contains: userId, consumerId, role, permissions
```

#### Required Permissions

| Operation | Required Role | Permission |
|-----------|--------------|------------|
| List/Read | TELLER+ | accounts:read |
| Create | BRANCH_MANAGER+ | accounts:write |
| Update | BRANCH_MANAGER+ | accounts:write |
| Delete | SUPERVISOR | accounts:delete |

## Client Library Usage

### Installation

```bash
npm install @fakebank/accounts-client
```

### Basic Setup

```typescript
import { AccountsClient } from '@fakebank/accounts-client';

const client = new AccountsClient({
  baseUrl: 'http://localhost:3002',
  token: 'your-jwt-token',
  timeout: 30000
});
```

### Common Operations

#### Creating an Account

```typescript
import { 
  AccountsClient, 
  CreateAccountDto,
  AccountType 
} from '@fakebank/accounts-client';

async function createCheckingAccount(consumerId: string) {
  const accountData: CreateAccountDto = {
    consumerId,
    accountType: AccountType.CHECKING,
    metadata: {
      accountSubtype: 'checking',
      overdraftProtection: true,
      minimumBalance: 100,
      monthlyFee: 12
    }
  };

  try {
    const account = await client.createAccount(accountData);
    console.log('Account created:', account.accountNumber);
    return account;
  } catch (error) {
    if (error instanceof ValidationError) {
      console.error('Validation failed:', error.details);
    } else if (error instanceof ForbiddenError) {
      console.error('Insufficient permissions');
    }
    throw error;
  }
}
```

#### Searching Accounts

```typescript
async function searchActiveAccounts(consumerId?: string) {
  const searchParams = {
    consumerId,
    status: 'active',
    page: 1,
    limit: 50,
    sortBy: 'createdAt',
    sortOrder: 'desc'
  };

  const results = await client.searchAccounts(searchParams);
  
  console.log(`Found ${results.total} accounts`);
  console.log(`Showing page ${results.page} of ${results.totalPages}`);
  
  return results.data;
}
```

#### Account History

```typescript
async function getAccountHistory(accountId: string, months: number = 12) {
  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() - months);

  const history = await client.getAccountHistory(accountId, {
    startDate: startDate.toISOString(),
    endDate: new Date().toISOString(),
    limit: 100
  });

  // Process monthly snapshots
  history.forEach(snapshot => {
    console.log(`${snapshot.statementDate}: $${snapshot.statementBalance}`);
  });

  return history;
}
```

### Advanced Usage

#### Retry Configuration

```typescript
const client = new AccountsClient({
  baseUrl: 'http://localhost:3002',
  token: 'your-jwt-token',
  retryConfig: {
    maxRetries: 3,
    retryDelay: 1000,
    retryCondition: (error) => {
      return error.response?.status >= 500 || error.code === 'ECONNABORTED';
    }
  }
});
```

#### Custom Headers

```typescript
const client = new AccountsClient({
  baseUrl: 'http://localhost:3002',
  token: 'your-jwt-token',
  headers: {
    'X-Correlation-ID': generateCorrelationId(),
    'X-Client-Version': '1.0.0'
  }
});
```

#### Interceptors

```typescript
// Request interceptor
client.addRequestInterceptor((config) => {
  console.log(`Making request to ${config.url}`);
  return config;
});

// Response interceptor
client.addResponseInterceptor(
  (response) => {
    console.log(`Response time: ${response.headers['x-response-time']}ms`);
    return response;
  },
  (error) => {
    logError(error);
    return Promise.reject(error);
  }
);
```

## Integration Patterns

### 1. Synchronous Request-Response

Best for: Real-time operations, immediate feedback

```typescript
class PaymentService {
  async processPayment(accountNumber: string, amount: number) {
    // 1. Get account details
    const account = await accountsClient.getAccountByNumber(accountNumber);
    
    // 2. Validate account status
    if (account.status !== 'active') {
      throw new Error('Account is not active');
    }
    
    // 3. Check account type specific rules
    if (account.accountType === 'savings') {
      await this.validateSavingsWithdrawal(account, amount);
    }
    
    // 4. Process payment
    return await this.executePayment(account, amount);
  }
}
```

### 2. Asynchronous Event-Driven

Best for: Decoupled systems, eventual consistency

```typescript
class AccountEventHandler {
  async handleAccountCreated(event: AccountCreatedEvent) {
    // React to account creation
    await notificationService.sendWelcomeEmail(event.consumerId);
    await analyticsService.trackAccountCreation(event);
    await fraudService.performInitialCheck(event.accountId);
  }

  async handleAccountClosed(event: AccountClosedEvent) {
    // Clean up related data
    await transactionService.archiveTransactions(event.accountId);
    await notificationService.sendClosureConfirmation(event.consumerId);
  }
}
```

### 3. Batch Processing

Best for: Reports, data synchronization, bulk operations

```typescript
class AccountReportGenerator {
  async generateMonthlyReport() {
    const batchSize = 100;
    let page = 1;
    let hasMore = true;
    const report = [];

    while (hasMore) {
      const response = await accountsClient.getAccounts(page, batchSize);
      
      for (const account of response.data) {
        const summary = await this.processAccount(account);
        report.push(summary);
      }
      
      hasMore = page < response.totalPages;
      page++;
      
      // Rate limiting
      await sleep(100);
    }

    return report;
  }
}
```

### 4. Circuit Breaker Pattern

Best for: Resilience, handling service failures

```typescript
import CircuitBreaker from 'opossum';

class ResilientAccountService {
  private circuit: CircuitBreaker;

  constructor() {
    this.circuit = new CircuitBreaker(
      this.getAccountWithFallback.bind(this),
      {
        timeout: 3000,
        errorThresholdPercentage: 50,
        resetTimeout: 30000
      }
    );

    this.circuit.on('open', () => {
      console.warn('Circuit breaker is open');
    });
  }

  async getAccount(accountId: string) {
    return this.circuit.fire(accountId);
  }

  private async getAccountWithFallback(accountId: string) {
    try {
      return await accountsClient.getAccountById(accountId);
    } catch (error) {
      // Fallback to cache
      const cached = await cache.get(`account:${accountId}`);
      if (cached) {
        return { ...cached, fromCache: true };
      }
      throw error;
    }
  }
}
```

### 5. Saga Pattern

Best for: Distributed transactions, complex workflows

```typescript
class AccountOpeningSaga {
  async execute(request: AccountOpeningRequest) {
    const saga = new Saga();
    
    try {
      // Step 1: Validate consumer
      const consumer = await saga.step(
        'validate-consumer',
        () => consumerService.validate(request.consumerId),
        () => {} // No compensation needed
      );

      // Step 2: Create account
      const account = await saga.step(
        'create-account',
        () => accountsClient.createAccount(request),
        () => accountsClient.deleteAccount(account.id)
      );

      // Step 3: Set initial balance
      await saga.step(
        'set-balance',
        () => transactionService.setInitialBalance(account.id, request.initialDeposit),
        () => transactionService.reverseTransaction(account.id)
      );

      // Step 4: Send welcome kit
      await saga.step(
        'send-welcome',
        () => fulfillmentService.sendWelcomeKit(account),
        () => fulfillmentService.cancelWelcomeKit(account.id)
      );

      return account;
    } catch (error) {
      await saga.compensate();
      throw error;
    }
  }
}
```

## Event-Driven Integration

### Publishing Events

The Accounts service publishes events for:

```typescript
interface AccountEvents {
  'account.created': AccountCreatedEvent;
  'account.updated': AccountUpdatedEvent;
  'account.closed': AccountClosedEvent;
  'account.suspended': AccountSuspendedEvent;
  'account.reactivated': AccountReactivatedEvent;
}
```

### Event Schema

```typescript
interface AccountCreatedEvent {
  eventId: string;
  eventType: 'account.created';
  timestamp: string;
  accountId: string;
  consumerId: string;
  accountType: AccountType;
  accountNumber: string;
  metadata: Record<string, any>;
}
```

### Subscribing to Events

```typescript
class AccountEventSubscriber {
  async subscribe() {
    eventBus.on('account.created', async (event: AccountCreatedEvent) => {
      try {
        await this.handleAccountCreated(event);
        await eventBus.acknowledge(event.eventId);
      } catch (error) {
        await eventBus.retry(event.eventId, error);
      }
    });
  }

  private async handleAccountCreated(event: AccountCreatedEvent) {
    // Process the event
    console.log(`New account created: ${event.accountNumber}`);
    
    // Update local cache
    await cache.set(`account:${event.accountId}`, event);
    
    // Trigger workflows
    await this.triggerWelcomeWorkflow(event);
  }
}
```

## Error Handling

### Error Types

```typescript
import {
  AccountsClientError,
  ValidationError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
  ServiceUnavailableError
} from '@fakebank/accounts-client';
```

### Comprehensive Error Handling

```typescript
async function safeAccountOperation(accountId: string) {
  try {
    const account = await accountsClient.getAccountById(accountId);
    return account;
  } catch (error) {
    if (error instanceof NotFoundError) {
      // Account doesn't exist
      logger.warn(`Account not found: ${accountId}`);
      return null;
    } else if (error instanceof UnauthorizedError) {
      // Token expired or invalid
      await refreshToken();
      return safeAccountOperation(accountId); // Retry
    } else if (error instanceof ForbiddenError) {
      // Insufficient permissions
      logger.error('Access denied to account', { accountId, error });
      throw new AccessDeniedError('Cannot access account');
    } else if (error instanceof ServiceUnavailableError) {
      // Service is down
      logger.error('Accounts service unavailable', { error });
      // Fall back to cache or queue for later
      return getCachedAccount(accountId);
    } else if (error instanceof ValidationError) {
      // Invalid request
      logger.error('Validation error', { error: error.details });
      throw error;
    } else {
      // Unexpected error
      logger.error('Unexpected error accessing account', { accountId, error });
      throw new SystemError('Failed to access account');
    }
  }
}
```

### Retry Strategies

```typescript
class RetryableAccountsClient {
  async withRetry<T>(
    operation: () => Promise<T>,
    maxAttempts: number = 3
  ): Promise<T> {
    let lastError: Error;
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        
        if (!this.isRetryable(error) || attempt === maxAttempts) {
          throw error;
        }
        
        const delay = this.calculateBackoff(attempt);
        logger.warn(`Retry attempt ${attempt} after ${delay}ms`, { error });
        await sleep(delay);
      }
    }
    
    throw lastError!;
  }

  private isRetryable(error: any): boolean {
    return error instanceof ServiceUnavailableError ||
           error instanceof NetworkError ||
           (error.response?.status >= 500);
  }

  private calculateBackoff(attempt: number): number {
    return Math.min(1000 * Math.pow(2, attempt - 1), 10000);
  }
}
```

## Testing Integration

### Mock Client

```typescript
import { MockAccountsClient } from '@fakebank/accounts-client/testing';

describe('PaymentService', () => {
  let mockClient: MockAccountsClient;
  let paymentService: PaymentService;

  beforeEach(() => {
    mockClient = new MockAccountsClient();
    paymentService = new PaymentService(mockClient);
  });

  it('should process payment for active account', async () => {
    // Arrange
    const mockAccount = {
      id: 'acc-123',
      accountNumber: '1234567890',
      status: 'active',
      accountType: 'checking'
    };
    
    mockClient.mockGetAccountByNumber(mockAccount);

    // Act
    const result = await paymentService.processPayment('1234567890', 100);

    // Assert
    expect(result.success).toBe(true);
    expect(mockClient.getAccountByNumber).toHaveBeenCalledWith('1234567890');
  });
});
```

### Integration Test Setup

```typescript
import { AccountsClient } from '@fakebank/accounts-client';
import { TestServer } from './test-utils';

describe('Accounts Integration', () => {
  let server: TestServer;
  let client: AccountsClient;

  beforeAll(async () => {
    server = await TestServer.start();
    client = new AccountsClient({
      baseUrl: server.url,
      token: server.generateTestToken('BRANCH_MANAGER')
    });
  });

  afterAll(async () => {
    await server.stop();
  });

  it('should create and retrieve account', async () => {
    // Create account
    const created = await client.createAccount({
      consumerId: 'C-123-456-789',
      accountType: 'checking',
      metadata: {
        accountSubtype: 'checking',
        overdraftProtection: true
      }
    });

    // Retrieve account
    const retrieved = await client.getAccountById(created.id);

    expect(retrieved).toEqual(created);
  });
});
```

### Contract Testing

```typescript
import { Pact } from '@pact-foundation/pact';

describe('Accounts Service Contract', () => {
  const provider = new Pact({
    consumer: 'PaymentService',
    provider: 'AccountsService',
    port: 8080
  });

  beforeAll(() => provider.setup());
  afterAll(() => provider.finalize());

  it('should get account by number', async () => {
    // Define expected interaction
    await provider.addInteraction({
      state: 'account 1234567890 exists',
      uponReceiving: 'a request for account by number',
      withRequest: {
        method: 'GET',
        path: '/api/v1/accounts/by-number/1234567890',
        headers: {
          Authorization: 'Bearer token'
        }
      },
      willRespondWith: {
        status: 200,
        body: {
          id: '123',
          accountNumber: '1234567890',
          status: 'active'
        }
      }
    });

    // Test the interaction
    const client = new AccountsClient({
      baseUrl: provider.mockService.baseUrl,
      token: 'token'
    });

    const account = await client.getAccountByNumber('1234567890');
    expect(account.accountNumber).toBe('1234567890');
  });
});
```

## Performance Considerations

### Caching Strategy

```typescript
class CachedAccountsService {
  private cache: Redis;
  private client: AccountsClient;

  async getAccount(accountId: string): Promise<Account> {
    // Try cache first
    const cacheKey = `account:${accountId}`;
    const cached = await this.cache.get(cacheKey);
    
    if (cached) {
      return JSON.parse(cached);
    }

    // Fetch from service
    const account = await this.client.getAccountById(accountId);
    
    // Cache with TTL based on account type
    const ttl = this.getTTL(account.accountType);
    await this.cache.setex(cacheKey, ttl, JSON.stringify(account));
    
    return account;
  }

  private getTTL(accountType: AccountType): number {
    const ttlMap = {
      checking: 3600,    // 1 hour
      savings: 3600,     // 1 hour
      credit: 1800,      // 30 minutes (more volatile)
      mortgage: 86400,   // 24 hours (rarely changes)
      ira: 86400,        // 24 hours
      '401k': 86400      // 24 hours
    };
    return ttlMap[accountType] || 3600;
  }
}
```

### Batch Operations

```typescript
class BatchAccountProcessor {
  async processBatch(accountIds: string[]) {
    // Chunk requests to avoid overwhelming the service
    const chunks = chunk(accountIds, 50);
    const results = [];

    for (const chunk of chunks) {
      // Parallel requests within chunk
      const promises = chunk.map(id => 
        this.processAccount(id).catch(error => ({
          id,
          error: error.message
        }))
      );

      const chunkResults = await Promise.all(promises);
      results.push(...chunkResults);

      // Rate limiting between chunks
      await sleep(100);
    }

    return results;
  }
}
```

### Connection Pooling

```typescript
const clientConfig = {
  baseUrl: 'http://localhost:3002',
  token: 'your-token',
  httpAgent: new http.Agent({
    keepAlive: true,
    maxSockets: 50,
    maxFreeSockets: 10,
    timeout: 60000,
    freeSocketTimeout: 30000
  })
};
```

## Security Best Practices

### Token Management

```typescript
class SecureAccountsClient {
  private tokenManager: TokenManager;
  private client: AccountsClient;

  async makeRequest(operation: () => Promise<any>) {
    // Ensure token is valid
    const token = await this.tokenManager.getValidToken();
    this.client.setToken(token);

    try {
      return await operation();
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        // Token might be expired, refresh and retry
        const newToken = await this.tokenManager.refreshToken();
        this.client.setToken(newToken);
        return await operation();
      }
      throw error;
    }
  }
}
```

### Data Encryption

```typescript
class EncryptedAccountStorage {
  async storeAccountData(account: Account) {
    // Encrypt sensitive fields
    const encrypted = {
      ...account,
      accountNumber: await encrypt(account.accountNumber),
      metadata: await encrypt(JSON.stringify(account.metadata))
    };

    await database.save('accounts', encrypted);
  }

  async retrieveAccountData(accountId: string) {
    const encrypted = await database.get('accounts', accountId);
    
    return {
      ...encrypted,
      accountNumber: await decrypt(encrypted.accountNumber),
      metadata: JSON.parse(await decrypt(encrypted.metadata))
    };
  }
}
```

### Audit Logging

```typescript
class AuditedAccountsClient extends AccountsClient {
  async createAccount(data: CreateAccountDto): Promise<Account> {
    const startTime = Date.now();
    const correlationId = generateCorrelationId();

    try {
      const result = await super.createAccount(data);
      
      await auditLog.log({
        action: 'CREATE_ACCOUNT',
        userId: this.getCurrentUserId(),
        accountId: result.id,
        accountType: data.accountType,
        correlationId,
        duration: Date.now() - startTime,
        status: 'SUCCESS'
      });

      return result;
    } catch (error) {
      await auditLog.log({
        action: 'CREATE_ACCOUNT',
        userId: this.getCurrentUserId(),
        accountType: data.accountType,
        correlationId,
        duration: Date.now() - startTime,
        status: 'FAILURE',
        error: error.message
      });

      throw error;
    }
  }
}
```

## Troubleshooting

### Common Integration Issues

1. **Connection Timeouts**
   ```typescript
   // Increase timeout
   const client = new AccountsClient({
     baseUrl: 'http://localhost:3002',
     timeout: 60000 // 60 seconds
   });
   ```

2. **Rate Limiting**
   ```typescript
   // Implement exponential backoff
   async function handleRateLimit(error: any) {
     if (error.response?.status === 429) {
       const retryAfter = error.response.headers['retry-after'];
       await sleep(retryAfter * 1000);
       return true; // Retry
     }
     return false;
   }
   ```

3. **Service Discovery**
   ```typescript
   // Dynamic service discovery
   class DiscoverableAccountsClient {
     async getServiceUrl(): Promise<string> {
       const instances = await consul.health.service('accounts-service');
       const healthy = instances.filter(i => i.Checks.every(c => c.Status === 'passing'));
       
       if (healthy.length === 0) {
         throw new Error('No healthy accounts service instances');
       }
       
       const instance = healthy[Math.floor(Math.random() * healthy.length)];
       return `http://${instance.Service.Address}:${instance.Service.Port}`;
     }
   }
   ```

### Debug Logging

```typescript
// Enable debug logging
const client = new AccountsClient({
  baseUrl: 'http://localhost:3002',
  token: 'your-token',
  debug: true,
  logger: {
    debug: (msg, meta) => console.log('[DEBUG]', msg, meta),
    info: (msg, meta) => console.log('[INFO]', msg, meta),
    warn: (msg, meta) => console.warn('[WARN]', msg, meta),
    error: (msg, meta) => console.error('[ERROR]', msg, meta)
  }
});
```

### Health Checks

```typescript
class HealthMonitor {
  async checkAccountsService(): Promise<HealthStatus> {
    try {
      const response = await axios.get(`${baseUrl}/api/v1/health/detailed`, {
        timeout: 5000,
        headers: { Authorization: `Bearer ${token}` }
      });

      return {
        status: response.data.status,
        latency: response.data.database.latency,
        dependencies: response.data.dependencies
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message
      };
    }
  }
}
```

## Support Resources

- **Documentation**: https://github.com/fakebank/accounts/wiki
- **API Reference**: https://api.fakebank.com/docs
- **Client Library**: https://npmjs.com/package/@fakebank/accounts-client
- **Support Email**: integration-support@fakebank.com
- **Slack Channel**: #accounts-integration