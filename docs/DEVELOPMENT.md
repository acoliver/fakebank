# FakeBank Development Guide

Guidelines for developing and contributing to the FakeBank microservices demonstration project.

⚠️ **IMPORTANT: This is a demonstration project for data lineage testing only. Development practices here are simplified and not suitable for production systems.**

## Table of Contents

1. [Getting Started](#getting-started)
2. [Development Environment](#development-environment)
3. [Project Structure](#project-structure)
4. [Development Workflow](#development-workflow)
5. [Coding Standards](#coding-standards)
6. [Testing Guidelines](#testing-guidelines)
7. [Service Development](#service-development)
8. [Client Library Development](#client-library-development)
9. [Debugging](#debugging)
10. [Common Tasks](#common-tasks)

## Getting Started

### Prerequisites

- Node.js 20.x or higher
- npm 9.x or higher
- Git
- Docker Desktop (optional but recommended)
- VS Code or similar TypeScript-capable IDE
- SQLite3 command-line tools (optional)

### Initial Setup

1. **Clone the repository**:
```bash
git clone https://github.com/fakebank/fakebank.git
cd fakebank
```

2. **Install dependencies for all services**:
```bash
# Run from project root
./scripts/install-all.sh

# Or manually for each service
for service in security consumer accounts creditrating riskassessment fakebankweb; do
  cd $service
  npm install
  cd ..
done
```

3. **Set up environment variables**:
```bash
# Copy example env files
for service in security consumer accounts creditrating riskassessment fakebankweb; do
  cd $service
  cp .env.example .env
  cd ..
done
```

4. **Initialize databases**:
```bash
# Services will create databases on first run
# Or manually create them
mkdir -p data
touch data/security.db data/consumer.db data/accounts.db data/creditrating.db data/riskassessment.db
```

## Development Environment

### Recommended VS Code Extensions

- ESLint
- Prettier
- TypeScript and JavaScript Language Features
- REST Client (for testing APIs)
- SQLite Viewer
- Docker
- GitLens

### VS Code Settings

`.vscode/settings.json`:
```json
{
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "typescript.tsdk": "node_modules/typescript/lib",
  "files.exclude": {
    "**/node_modules": true,
    "**/dist": true,
    "**/*.js": {"when": "$(basename).ts"},
    "**/*.js.map": true
  }
}
```

## Project Structure

### Repository Layout
```
fakebank/
├── docs/                    # Project documentation
├── scripts/                 # Utility scripts
├── data/                   # Data and lineage files (gitignored)
├── security/               # Security microservice
├── consumer/               # Consumer microservice
├── accounts/               # Accounts microservice
├── creditrating/           # Credit Rating microservice
├── riskassessment/        # Risk Assessment microservice
├── fakebankweb/           # Web Portal (Next.js)
├── docker-compose.yml     # Full system Docker setup
└── README.md              # Main project documentation
```

### Service Structure
```
[service-name]/
├── src/                   # Source code
│   ├── controllers/       # Request handlers
│   ├── services/         # Business logic
│   ├── models/           # Database models
│   ├── middleware/       # Express middleware
│   ├── routes/           # Route definitions
│   ├── utils/            # Utilities
│   ├── types/            # TypeScript types
│   ├── config/           # Configuration
│   └── index.ts          # Entry point
├── tests/                # Test files
│   ├── unit/             # Unit tests
│   ├── integration/      # Integration tests
│   └── fixtures/         # Test data
├── client/               # TypeScript client library
├── scripts/              # Service-specific scripts
├── package.json          # Dependencies
├── tsconfig.json         # TypeScript config
├── vitest.config.ts      # Test configuration
├── Dockerfile            # Container definition
└── README.md             # Service documentation
```

## Development Workflow

### 1. Starting Services for Development

**Option A: Run all services**
```bash
# Using the provided script
./scripts/start-all-dev.sh

# Or with Docker
docker-compose up
```

**Option B: Run specific services**
```bash
# Terminal 1 - Security Service (required for all others)
cd security && npm run dev

# Terminal 2 - Consumer Service
cd consumer && npm run dev

# Terminal 3 - Other services as needed
cd accounts && npm run dev
```

### 2. Making Changes

1. **Create a feature branch**:
```bash
git checkout -b feature/your-feature-name
```

2. **Make your changes**:
- Follow the coding standards
- Write tests for new functionality
- Update documentation

3. **Run tests**:
```bash
npm test
npm run lint
npm run typecheck
```

4. **Test integration**:
```bash
# Run integration tests
npm run test:integration

# Test with other services
curl http://localhost:3001/health
```

### 3. Service Dependencies

Services must be started in order due to dependencies:

```
1. Security Service (no dependencies)
2. Consumer Service (depends on Security)
3. Accounts Service (depends on Security, Consumer)
4. Credit Rating Service (depends on Security)
5. Risk Assessment Service (depends on Security, Credit Rating)
6. Web Portal (depends on all services)
```

## Coding Standards

### TypeScript Guidelines

1. **Use strict TypeScript**:
```typescript
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true
  }
}
```

2. **Define interfaces for all data structures**:
```typescript
interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}
```

3. **Use enums for constants**:
```typescript
enum AccountType {
  CHECKING = 'checking',
  SAVINGS = 'savings',
  CREDIT = 'credit'
}
```

4. **Avoid `any` type**:
```typescript
// Bad
function processData(data: any) { }

// Good
function processData(data: Customer) { }
```

### Express.js Patterns

1. **Use async/await with error handling**:
```typescript
router.get('/customers/:id', async (req, res, next) => {
  try {
    const customer = await customerService.findById(req.params.id);
    res.json(customer);
  } catch (error) {
    next(error);
  }
});
```

2. **Validate request data**:
```typescript
import { z } from 'zod';

const createCustomerSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email()
});

router.post('/customers', validateBody(createCustomerSchema), async (req, res) => {
  // Request body is validated
});
```

3. **Use middleware for cross-cutting concerns**:
```typescript
// Authentication
router.use(authenticate);

// Request logging
router.use(requestLogger);

// Error handling
app.use(errorHandler);
```

### Database Patterns

1. **Use transactions for multi-step operations**:
```typescript
async function transferFunds(fromId: string, toId: string, amount: number) {
  const connection = await getConnection();
  await connection.transaction(async (manager) => {
    await manager.decrement(Account, { id: fromId }, 'balance', amount);
    await manager.increment(Account, { id: toId }, 'balance', amount);
  });
}
```

2. **Use proper indexes**:
```typescript
@Entity()
@Index(['email'], { unique: true })
@Index(['deletedAt', 'lastName'])
class Customer {
  // ...
}
```

## Testing Guidelines

### Test Structure

```typescript
describe('CustomerService', () => {
  let service: CustomerService;
  
  beforeEach(() => {
    service = new CustomerService();
  });
  
  describe('findById', () => {
    it('should return customer when found', async () => {
      const customer = await service.findById('C-123-456-789');
      expect(customer).toBeDefined();
      expect(customer.id).toBe('C-123-456-789');
    });
    
    it('should throw NotFoundError when not found', async () => {
      await expect(service.findById('invalid')).rejects.toThrow(NotFoundError);
    });
  });
});
```

### Test Categories

1. **Unit Tests**: Test individual functions/methods
2. **Integration Tests**: Test API endpoints
3. **E2E Tests**: Test complete workflows

### Running Tests

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test file
npm test CustomerService

# Run in watch mode
npm run test:watch

# Run only unit tests
npm test -- tests/unit

# Run only integration tests
npm test -- tests/integration
```

## Service Development

### Creating a New Endpoint

1. **Define the route**:
```typescript
// src/routes/customer.routes.ts
router.get('/customers/stats', authorize(['SUPERVISOR']), getCustomerStats);
```

2. **Implement the controller**:
```typescript
// src/controllers/CustomerController.ts
export async function getCustomerStats(req: Request, res: Response) {
  const stats = await customerService.getStats();
  res.json(stats);
}
```

3. **Add business logic**:
```typescript
// src/services/CustomerService.ts
async getStats() {
  const total = await this.repository.count();
  const active = await this.repository.count({ deletedAt: null });
  return { total, active };
}
```

4. **Write tests**:
```typescript
// tests/integration/customer.test.ts
it('GET /customers/stats returns statistics', async () => {
  const response = await request(app)
    .get('/api/v1/customers/stats')
    .set('Authorization', `Bearer ${supervisorToken}`);
    
  expect(response.status).toBe(200);
  expect(response.body).toHaveProperty('total');
  expect(response.body).toHaveProperty('active');
});
```

### Adding a New Service

1. **Copy the service template**:
```bash
cp -r templates/service-template new-service
cd new-service
npm install
```

2. **Update configuration**:
- Port number in `.env`
- Service name in `package.json`
- API routes prefix

3. **Implement core functionality**:
- Models
- Services
- Controllers
- Routes

4. **Create client library**:
- TypeScript client in `client/` directory
- Publish to npm (if needed)

## Client Library Development

### Structure
```typescript
// client/src/CustomerClient.ts
export class CustomerClient {
  constructor(private config: ClientConfig) {}
  
  async getCustomer(id: string): Promise<Customer> {
    const response = await this.request(`/customers/${id}`);
    return response.data;
  }
  
  private async request(path: string, options?: RequestOptions) {
    // Add authentication, retry logic, etc.
  }
}
```

### Building Client Libraries

```bash
cd [service]/client
npm run build
npm pack  # Creates tarball for local testing
```

## Debugging

### Local Debugging

1. **VS Code Launch Configuration**:
```json
{
  "type": "node",
  "request": "launch",
  "name": "Debug Security Service",
  "program": "${workspaceFolder}/security/src/index.ts",
  "preLaunchTask": "tsc: build - security/tsconfig.json",
  "outFiles": ["${workspaceFolder}/security/dist/**/*.js"],
  "env": {
    "NODE_ENV": "development",
    "LOG_LEVEL": "debug"
  }
}
```

2. **Debug Logging**:
```typescript
import { logger } from './utils/logger';

logger.debug('Processing request', { 
  customerId: id, 
  action: 'update' 
});
```

3. **Database Inspection**:
```bash
# Open SQLite database
sqlite3 data/consumer.db

# Common queries
.tables
.schema customers
SELECT * FROM customers LIMIT 10;
```

### Common Issues

1. **Port Already in Use**:
```bash
# Find process using port
lsof -i :3001

# Kill process
kill -9 <PID>
```

2. **Database Locked**:
```bash
# Remove lock file
rm data/*.db-journal
```

3. **TypeScript Compilation Errors**:
```bash
# Clean and rebuild
rm -rf dist/
npm run build
```

## Common Tasks

### Seeding Test Data

```bash
# Credit Rating Service has built-in seeder
cd creditrating
npm run seed

# Other services may need manual data
cd accounts
npm run seed:dev
```

### Database Migrations

Since we use SQLite with simple schemas, migrations are handled automatically on startup. For schema changes:

1. Update the model
2. Delete the database file
3. Restart the service

### Updating Dependencies

```bash
# Check outdated packages
npm outdated

# Update all dependencies
npm update

# Update specific package
npm install package@latest
```

### Performance Profiling

```bash
# Run with profiler
node --inspect dist/index.js

# Open chrome://inspect in Chrome
# Start profiling
```

### Docker Development

```bash
# Build image
docker build -t fakebank/service:dev .

# Run with live reload
docker run -v $(pwd)/src:/app/src fakebank/service:dev

# Debug container
docker exec -it <container-id> /bin/sh
```

## Best Practices

1. **Keep services small and focused**
2. **Use TypeScript strictly**
3. **Write tests for all new code**
4. **Document API changes**
5. **Use meaningful commit messages**
6. **Handle errors gracefully**
7. **Log important operations**
8. **Validate all inputs**
9. **Use environment variables for configuration**
10. **Keep dependencies up to date**

## Troubleshooting

### Service Won't Start
- Check if port is already in use
- Verify all dependencies are installed
- Check environment variables
- Look at error logs

### Tests Failing
- Ensure test database is clean
- Check if services are running (for integration tests)
- Verify test data fixtures
- Run tests in isolation

### TypeScript Errors
- Run `npm run typecheck`
- Check tsconfig.json settings
- Ensure all dependencies have types
- Use `npm run build` to see all errors

---

Remember: This is a demonstration project. Many development practices here are simplified and would need significant enhancement for production use.