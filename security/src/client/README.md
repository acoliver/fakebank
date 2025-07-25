# @fakebank/security-client

TypeScript client library for interacting with the FakeBank Security Service.

## Installation

```bash
npm install @fakebank/security-client
```

## Usage

### Basic Setup

```typescript
import { SecurityClient } from '@fakebank/security-client';

const client = new SecurityClient({
  baseUrl: 'http://localhost:3001',
  timeout: 30000 // optional, defaults to 30 seconds
});
```

### Authentication

```typescript
// Login
try {
  const { token, user } = await client.login('username', 'password');
  console.log('Logged in as:', user.username);
  console.log('Token:', token);
} catch (error) {
  console.error('Login failed:', error.message);
}

// Verify a token
const verification = await client.verifyToken(token);
if (verification.valid) {
  console.log('Token is valid for user:', verification.user);
} else {
  console.log('Token is invalid:', verification.error);
}

// Refresh a token
const { token: newToken } = await client.refresh(oldToken);
```

### User Management

All user management endpoints require authentication. Pass the JWT token as the last parameter.

```typescript
// List all users (requires SUPERVISOR role)
const users = await client.listUsers(token);

// Get a specific user
const user = await client.getUser('U-123-456-789', token);

// Create a new user (requires SUPERVISOR role)
const newUser = await client.createUser({
  username: 'newuser',
  password: 'SecurePass123!',
  role: 'CUSTOMER_SERVICE'
}, token);

// Update a user (requires SUPERVISOR role)
const updatedUser = await client.updateUser('U-123-456-789', {
  role: 'BRANCH_MANAGER'
}, token);

// Deactivate a user (requires SUPERVISOR role)
await client.deactivateUser('U-123-456-789', token);
```

## Available Roles

- `CUSTOMER_SERVICE` - Basic user role for customer service agents
- `BRANCH_MANAGER` - Manager role with additional permissions
- `SUPERVISOR` - Admin role with full user management permissions
- `INFORMATION` - Read-only role for analysts and reporting

## Error Handling

The client throws errors for failed requests. Always wrap API calls in try-catch blocks:

```typescript
try {
  const result = await client.login('user', 'pass');
} catch (error) {
  if (error.message.includes('401')) {
    console.error('Invalid credentials');
  } else if (error.message.includes('429')) {
    console.error('Too many login attempts');
  } else {
    console.error('Unexpected error:', error);
  }
}
```

## TypeScript Support

This client is written in TypeScript and includes full type definitions:

```typescript
import { 
  SecurityClient,
  LoginResponse,
  UserInfo,
  UserRole,
  TokenVerificationResponse 
} from '@fakebank/security-client';
```

## API Reference

### SecurityClient

#### Constructor
- `new SecurityClient(config: SecurityClientConfig)`

#### Methods
- `login(username: string, password: string): Promise<LoginResponse>`
- `refresh(token: string): Promise<LoginResponse>`
- `verifyToken(token: string): Promise<TokenVerificationResponse>`
- `getUser(id: string, token: string): Promise<UserInfo>`
- `listUsers(token: string): Promise<UserInfo[]>`
- `createUser(data: CreateUserRequest, token: string): Promise<UserInfo>`
- `updateUser(id: string, data: UpdateUserRequest, token: string): Promise<UserInfo>`
- `deactivateUser(id: string, token: string): Promise<void>`

## License

MIT