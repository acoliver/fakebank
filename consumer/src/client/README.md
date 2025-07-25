# @fakebank/customer-client

TypeScript client library for the FakeBank Customer Service API.

## Installation

```bash
npm install @fakebank/customer-client
```

## Usage

```typescript
import { CustomerClient } from '@fakebank/customer-client';

// Initialize client
const client = new CustomerClient({
  baseUrl: 'http://localhost:3000',
  apiKey: 'your-auth-token',
  timeout: 5000 // optional, defaults to 30s
});

// Create a customer
const customer = await client.createCustomer({
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe@example.com',
  phone: '555-1234',
  address: '123 Main St',
  city: 'Anytown',
  state: 'CA',
  zip: '12345',
  ssn: '123-45-6789'
});

// Get customer by ID
const customer = await client.getCustomer('A-123-456-789');

// List customers with pagination
const customers = await client.listCustomers({ limit: 10, offset: 0 });

// Update customer
const updated = await client.updateCustomer('A-123-456-789', {
  email: 'newemail@example.com'
});

// Delete customer (soft delete)
await client.deleteCustomer('A-123-456-789');

// Search customers
const results = await client.searchCustomers({
  lastName: 'Doe',
  state: 'CA'
});

// Purge customer (permanent delete - requires SUPERVISOR role)
await client.purgeCustomer('A-123-456-789');
```

## API

### Constructor Options

- `baseUrl` (required): The base URL of the Customer Service API
- `apiKey` (required): Authentication token (Bearer token)
- `timeout` (optional): Request timeout in milliseconds (default: 30000)

### Methods

- `createCustomer(data: CreateCustomerRequest): Promise<Customer>`
- `getCustomer(id: string): Promise<Customer>`
- `listCustomers(params?: { limit?: number; offset?: number }): Promise<PaginatedResponse<Customer>>`
- `updateCustomer(id: string, data: UpdateCustomerRequest): Promise<Customer>`
- `deleteCustomer(id: string): Promise<void>`
- `searchCustomers(criteria: CustomerSearchRequest): Promise<PaginatedResponse<Customer>>`
- `purgeCustomer(id: string): Promise<void>`

## Authentication

This client requires authentication via Bearer token. The token should be obtained from the FakeBank Security Service and passed in the `apiKey` option.

## Error Handling

The client throws errors for various failure scenarios:
- Network errors
- Timeout errors
- HTTP errors (4xx, 5xx)
- Validation errors

```typescript
try {
  const customer = await client.getCustomer('invalid-id');
} catch (error) {
  if (error.message.includes('404')) {
    console.log('Customer not found');
  }
}
```

## Requirements

- Node.js >= 18
- TypeScript >= 5.0 (peer dependency)