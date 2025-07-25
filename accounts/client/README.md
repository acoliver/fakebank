# FakeBank Accounts Client

A TypeScript client library for interacting with the FakeBank Accounts microservice API.

## Installation

```bash
npm install @fakebank/accounts-client
# or
yarn add @fakebank/accounts-client
# or
pnpm add @fakebank/accounts-client
```

## Quick Start

```typescript
import { AccountsClient } from '@fakebank/accounts-client';

const client = new AccountsClient({
  baseUrl: 'http://localhost:3002',
  token: 'your-jwt-token'
});

// Get all accounts
const accounts = await client.getAccounts();
console.log(accounts.data);
```

## Configuration

The `AccountsClient` constructor accepts a configuration object:

```typescript
interface AccountsClientConfig {
  baseUrl: string;        // Base URL of the accounts service
  token?: string;         // JWT authentication token
  timeout?: number;       // Request timeout in milliseconds (default: 30000)
  headers?: Record<string, string>; // Additional headers
}
```

## Authentication

The client automatically includes the JWT token in the `Authorization` header for all requests:

```typescript
// Set token during initialization
const client = new AccountsClient({
  baseUrl: 'http://localhost:3002',
  token: 'your-jwt-token'
});

// Or set/update token later
client.setToken('new-jwt-token');

// Clear token
client.clearToken();
```

## API Methods

### Create Account
Creates a new account. Requires `BRANCH_MANAGER` or `SUPERVISOR` role.

```typescript
import { CreateAccountDto, AccountType } from '@fakebank/accounts-client';

const newAccount: CreateAccountDto = {
  consumerId: 'consumer-123',
  accountType: 'checking',
  metadata: {
    accountSubtype: 'checking',
    overdraftProtection: true,
    minimumBalance: 100,
    monthlyFee: 10
  }
};

const account = await client.createAccount(newAccount);
```

### Get All Accounts
Retrieves all accounts with pagination.

```typescript
const page = 1;
const pageSize = 20;
const response = await client.getAccounts(page, pageSize);

console.log(response.data);       // Array of accounts
console.log(response.total);      // Total number of accounts
console.log(response.totalPages); // Total number of pages
```

### Search Accounts
Search accounts with various filters.

```typescript
import { AccountSearchParams } from '@fakebank/accounts-client';

const searchParams: AccountSearchParams = {
  consumerId: 'consumer-123',
  accountType: 'credit',
  status: 'active',
  includeClosed: false
};

const results = await client.searchAccounts(searchParams);
```

### Get Account by ID
Retrieve a specific account by its ID.

```typescript
const account = await client.getAccountById('account-123');
```

### Get Account by Account Number
Retrieve an account by its account number.

```typescript
const account = await client.getAccountByNumber('1234567890');
```

### Get Accounts by Consumer
Retrieve all accounts belonging to a specific consumer.

```typescript
const accounts = await client.getAccountsByConsumer('consumer-123');
```

### Update Account
Update an account's status or metadata. Requires `BRANCH_MANAGER` or `SUPERVISOR` role.

```typescript
import { UpdateAccountDto } from '@fakebank/accounts-client';

const updateData: UpdateAccountDto = {
  status: 'suspended',
  metadata: {
    monthlyFee: 15
  }
};

const updatedAccount = await client.updateAccount('account-123', updateData);
```

### Delete Account
Delete an account. Requires `SUPERVISOR` role only.

```typescript
await client.deleteAccount('account-123');
```

### Get Account History
Retrieve account snapshots/history.

```typescript
import { AccountHistoryParams } from '@fakebank/accounts-client';

const historyParams: AccountHistoryParams = {
  startDate: '2024-01-01',
  endDate: '2024-12-31',
  limit: 100
};

const history = await client.getAccountHistory('account-123', historyParams);
```

## Account Types

The library exports all necessary TypeScript types:

### Account Types and Status
```typescript
type AccountType = 'credit' | 'checking' | 'savings' | 'ira' | '401k' | 'mortgage';
type AccountStatus = 'active' | 'suspended' | 'closed';
```

### Account Metadata Types

Each account type has specific metadata:

```typescript
// Credit Account
interface CreditAccountMetadata {
  issuer: 'visa' | 'mastercard' | 'amex' | 'discover';
  creditLimit: number;
  apr: number;
  annualFee: number;
  rewardsProgram?: string;
  expiryDate: string; // MM/YY
  cvv: string;
}

// Deposit Account (Checking/Savings)
interface DepositAccountMetadata {
  accountSubtype: 'checking' | 'savings';
  overdraftProtection: boolean;
  minimumBalance?: number;
  monthlyFee?: number;
}

// Investment Account (IRA/401k)
interface InvestmentAccountMetadata {
  accountSubtype: 'ira' | '401k';
  employer?: string;
  vestingSchedule?: string;
  matchPercentage?: number;
}

// Mortgage Account
interface MortgageAccountMetadata {
  propertyAddress: string;
  loanAmount: number;
  interestRate: number;
  termMonths: number;
  escrowBalance?: number;
}
```

## Error Handling

The client provides specific error classes for different scenarios:

```typescript
import {
  AccountsClientError,
  ValidationError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
  ServiceUnavailableError,
  NetworkError,
  TimeoutError
} from '@fakebank/accounts-client';

try {
  const account = await client.getAccountById('invalid-id');
} catch (error) {
  if (error instanceof NotFoundError) {
    console.error('Account not found');
  } else if (error instanceof UnauthorizedError) {
    console.error('Authentication required');
  } else if (error instanceof ForbiddenError) {
    console.error('Insufficient permissions');
  } else if (error instanceof ValidationError) {
    console.error('Invalid request data:', error.details);
  } else if (error instanceof NetworkError) {
    console.error('Network error:', error.message);
  } else if (error instanceof TimeoutError) {
    console.error('Request timed out');
  }
}
```

## Complete Example

```typescript
import { 
  AccountsClient, 
  AccountType,
  CreateAccountDto,
  CreditAccountMetadata 
} from '@fakebank/accounts-client';

async function main() {
  // Initialize client
  const client = new AccountsClient({
    baseUrl: 'http://localhost:3002',
    token: process.env.AUTH_TOKEN,
    timeout: 60000 // 60 seconds
  });

  try {
    // Create a credit card account
    const creditMetadata: CreditAccountMetadata = {
      issuer: 'visa',
      creditLimit: 5000,
      apr: 18.99,
      annualFee: 0,
      rewardsProgram: 'Cash Back',
      expiryDate: '12/28',
      cvv: '123'
    };

    const newAccount: CreateAccountDto = {
      consumerId: 'consumer-456',
      accountType: 'credit',
      metadata: creditMetadata
    };

    const account = await client.createAccount(newAccount);
    console.log('Created account:', account);

    // Search for all active credit accounts
    const searchResults = await client.searchAccounts({
      accountType: 'credit',
      status: 'active'
    });
    console.log(`Found ${searchResults.total} active credit accounts`);

    // Get account history
    const history = await client.getAccountHistory(account.id, {
      startDate: '2024-01-01',
      limit: 50
    });
    console.log(`Retrieved ${history.length} history records`);

  } catch (error) {
    if (error instanceof AccountsClientError) {
      console.error(`API Error (${error.statusCode}):`, error.message);
    } else {
      console.error('Unexpected error:', error);
    }
  }
}

main().catch(console.error);
```

## Development

### Building the Library

```bash
# Install dependencies
npm install

# Build the library
npm run build

# Watch mode for development
npm run build:watch
```

### Running Tests

```bash
# Run tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

### Type Checking

```bash
npm run typecheck
```

### Linting

```bash
# Check for issues
npm run lint

# Fix issues
npm run lint:fix
```

## License

MIT