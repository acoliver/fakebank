# Credit Rating Client Library

TypeScript client library for the FakeBank Credit Rating Service.

## Installation

```bash
npm install @fakebank/credit-rating-client
```

## Configuration

The client requires a configuration object with the service URL and an authentication token provider:

```typescript
import { CreditRatingClient } from '@fakebank/credit-rating-client';

const client = new CreditRatingClient({
  baseUrl: 'http://localhost:3003',
  getAuthToken: async () => {
    // Return a valid JWT token
    return 'your-jwt-token';
  }
});
```

## Methods

### searchConsumers(firstName?, lastName?)

Search for consumers by name. Returns an array of search results with masked SSNs.

```typescript
// Search by first name only
const results = await client.searchConsumers('John');

// Search by last name only
const results = await client.searchConsumers(undefined, 'Doe');

// Search by full name
const results = await client.searchConsumers('John', 'Doe');

// Results format
[
  {
    fullName: 'John Doe',
    ssn: 'XXX-XX-1234'
  }
]
```

### pullSoftReport(ssn)

Retrieve a soft credit report (no inquiry recorded).

```typescript
const report = await client.pullSoftReport('123-45-6789');

// Report includes:
// - Consumer information
// - Credit score
// - Current accounts
// - Public records
```

### pullHardReport(ssn)

Retrieve a comprehensive credit report. This records a hard inquiry.

```typescript
const report = await client.pullHardReport('123-45-6789');

// Report includes everything from soft pull plus:
// - Closed accounts
// - Payment history
// - All inquiries
// - Employment history
```

### checkHealth()

Check if the service is healthy.

```typescript
const isHealthy = await client.checkHealth();
// Returns: true if healthy, false otherwise
```

## Error Handling

All methods use async/await and will throw errors for failed requests:

```typescript
try {
  const report = await client.pullSoftReport('123-45-6789');
} catch (error) {
  console.error('Failed to pull credit report:', error.message);
}
```

### Common Errors

- **Authentication Failed**: Token is invalid or expired
- **Consumer Not Found**: SSN doesn't exist in the system
- **Insufficient Permissions**: User role not authorized
- **Network Error**: Connection to service failed

## TypeScript Support

The library is written in TypeScript and exports all necessary types:

```typescript
import { 
  CreditRatingClient,
  CreditRatingClientConfig,
  SearchResult,
  CreditReport,
  ConsumerInfo,
  Account,
  PublicRecord,
  Inquiry,
  Employment
} from '@fakebank/credit-rating-client';
```

## Example: Complete Credit Check Flow

```typescript
import { CreditRatingClient } from '@fakebank/credit-rating-client';
import { SecurityClient } from '@fakebank/security-client';

// Setup clients
const securityClient = new SecurityClient({
  baseUrl: 'http://localhost:3001'
});

const creditClient = new CreditRatingClient({
  baseUrl: 'http://localhost:3003',
  getAuthToken: async () => {
    const response = await securityClient.login('username', 'password');
    return response.token;
  }
});

// Search for consumer
const searchResults = await creditClient.searchConsumers('John', 'Doe');
if (searchResults.length === 0) {
  throw new Error('Consumer not found');
}

// Get full SSN from your system using the masked SSN
const fullSSN = await lookupFullSSN(searchResults[0].ssn);

// Perform credit check
const creditReport = await creditClient.pullHardReport(fullSSN);

console.log(`Credit Score: ${creditReport.creditScore}`);
console.log(`Current Accounts: ${creditReport.currentAccounts.length}`);
console.log(`Public Records: ${creditReport.publicRecords.length}`);
```

## Development

To build the client library:

```bash
cd src/client
npm install
npm run build
```

## License

MIT