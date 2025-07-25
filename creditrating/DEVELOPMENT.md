# Development Guide

This guide covers development setup, testing, and best practices for the Credit Rating Service.

## Development Setup

### Prerequisites

- Node.js 20+ (recommend using nvm)
- npm 9+
- SQLite3
- TypeScript 5+

### Initial Setup

1. Clone the repository
```bash
git clone https://github.com/fakebank/credit-rating-service.git
cd credit-rating-service
```

2. Install dependencies
```bash
npm install
```

3. Create environment file
```bash
cp .env.example .env
```

4. Build the project
```bash
npm run build
```

5. Seed test data
```bash
npm run seed
```

## Development Workflow

### Running in Development Mode

Use tsx for hot reloading during development:

```bash
npm run dev
```

This will:
- Watch for file changes
- Automatically restart the server
- Show TypeORM SQL queries in development
- Enable detailed logging

### Project Structure

```
src/
├── client/           # Client library code
├── controllers/      # Express route controllers
├── database/         # Database connection and seed scripts
├── middleware/       # Express middleware (auth, error handling)
├── models/          # TypeORM entity definitions
├── services/        # Business logic layer
├── types/           # TypeScript type definitions
├── utils/           # Utility functions (logger, config, errors)
├── app.ts           # Express application setup
├── index.ts         # Application entry point
└── routes.ts        # Route configuration
```

## Testing

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm test -- --watch

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- test/services/CreditScoreCalculator.test.ts
```

### Test Structure

```
test/
├── client/          # Client library tests
├── controllers/     # Controller unit tests
├── integration/     # Integration tests
├── middleware/      # Middleware tests
├── models/         # Model tests
└── services/       # Service unit tests
```

### Writing Tests

Tests use Vitest with the following patterns:

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('Component', () => {
  let component: Component;
  
  beforeEach(() => {
    // Setup
  });
  
  it('should do something', () => {
    // Test implementation
    expect(result).toBe(expected);
  });
});
```

### Mocking

Use Vitest's mocking capabilities:

```typescript
// Mock a module
vi.mock('@utils/logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn()
  }
}));

// Mock a dependency
const mockService = {
  method: vi.fn().mockResolvedValue(result)
};
```

## Code Quality

### TypeScript

Strict mode is enabled. Key rules:
- No `any` types
- Explicit return types for functions
- No unused variables (prefix with `_` if intentional)
- No non-null assertions

### Linting

```bash
# Run ESLint
npm run lint

# Auto-fix issues
npx eslint src --ext .ts --fix
```

Key ESLint rules:
- Complexity limit: 20
- Max function lines: 50
- No console.log statements
- Explicit member accessibility

### Type Checking

```bash
# Check types without building
npm run typecheck
```

## Database

### Working with TypeORM

The service uses TypeORM with SQLite. Key patterns:

```typescript
// Get repository
const consumerRepo = dataSource.getRepository(Consumer);

// Find with relations
const consumer = await consumerRepo.findOne({
  where: { ssn },
  relations: ['accounts', 'publicRecords']
});

// Use query builder for complex queries
const results = await consumerRepo
  .createQueryBuilder('consumer')
  .where('consumer.firstName LIKE :name', { name: `%${firstName}%` })
  .getMany();
```

### Migrations

Currently using synchronize mode for development. For production:

```bash
# Generate migration
npx typeorm migration:generate -n MigrationName

# Run migrations
npx typeorm migration:run
```

## Debugging

### VS Code Configuration

Add to `.vscode/launch.json`:

```json
{
  "type": "node",
  "request": "launch",
  "name": "Debug Dev Server",
  "runtimeExecutable": "npm",
  "runtimeArgs": ["run", "dev"],
  "console": "integratedTerminal",
  "skipFiles": ["<node_internals>/**"]
}
```

### Logging

The service uses Winston for structured logging:

```typescript
import { logger } from '@utils/logger';

logger.info('Operation completed', { 
  userId: user.id,
  operation: 'creditPull'
});

logger.error('Operation failed', error);
```

Log levels:
- `error`: Error conditions
- `warn`: Warning conditions
- `info`: Informational messages
- `debug`: Debug messages (dev only)

## Security Considerations

1. **Never log sensitive data** (SSNs, full account numbers)
2. **Always validate input** using TypeScript types
3. **Use parameterized queries** to prevent SQL injection
4. **Authenticate all endpoints** except health check
5. **Validate JWT tokens** on every request

## Performance

### Database Optimization

- Use indexes on frequently queried fields (SSN, names)
- Limit relations loading with select/loadRelationIds
- Use pagination for large result sets
- Cache credit scores (already stored on Consumer)

### API Best Practices

- Return only necessary data
- Use HTTP status codes correctly
- Implement request validation
- Add request/response compression

## Troubleshooting

### Common Issues

**TypeORM Column Type Errors**
- Ensure `reflect-metadata` is imported
- Add explicit column types for string fields

**Module Resolution Errors**
- Check tsconfig paths configuration
- Verify imports use correct aliases

**Test Failures**
- Clear test database: `rm test.db`
- Check for timing issues in async tests

### Debug Mode

Enable detailed logging:

```bash
LOG_LEVEL=debug npm run dev
```

Enable SQL query logging:

```bash
DATABASE_LOGGING=true npm run dev
```

## Contributing

1. Create a feature branch
2. Write tests for new functionality
3. Ensure all tests pass
4. Run linting and type checks
5. Update documentation
6. Submit pull request

### Commit Guidelines

Use conventional commits:
- `feat:` New features
- `fix:` Bug fixes
- `docs:` Documentation changes
- `test:` Test additions/changes
- `refactor:` Code refactoring
- `chore:` Build/tooling changes