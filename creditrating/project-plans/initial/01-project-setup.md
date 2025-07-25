# Phase 1 – Project Setup and Configuration (credit-rating-service)

## Goal

Initialize the FakeBank Credit Rating Service project with proper TypeScript configuration, dependencies, and directory structure following established patterns from the security service.

## Deliverables

- `package.json` - Project configuration with all required dependencies
- `tsconfig.json` - TypeScript configuration with path aliases
- `.gitignore` - Git ignore patterns
- `.env.example` - Example environment variables
- `src/` - Source directory structure
- `src/types/index.ts` - Core type definitions
- `src/utils/logger.ts` - Winston logger configuration
- `src/utils/config.ts` - Environment configuration loader
- `test/setup.ts` - Test setup configuration
- `vitest.config.ts` - Vitest test runner configuration

## Checklist (implementer)

- [ ] Initialize npm project with `npm init -y`
- [ ] Install production dependencies
- [ ] Install development dependencies
- [ ] Create TypeScript configuration with strict mode and path aliases
- [ ] Create directory structure matching security service patterns
- [ ] Define core types for credit data structures
- [ ] Set up Winston logger with appropriate configuration
- [ ] Create environment configuration loader
- [ ] Set up Vitest for testing
- [ ] Create .env.example with all required variables
- [ ] Verify TypeScript compilation works
- [ ] Verify ESLint configuration is working

## Dependencies to Install

### Production Dependencies
```json
{
  "@fakebank/security-client": "file:../security/src/client",
  "express": "^4.18.2",
  "typeorm": "^0.3.17",
  "sqlite3": "^5.1.6",
  "winston": "^3.11.0",
  "dotenv": "^16.3.1",
  "cors": "^2.8.5",
  "helmet": "^7.1.0"
}
```

### Development Dependencies
```json
{
  "@types/node": "^20.10.0",
  "@types/express": "^4.17.21",
  "@types/cors": "^2.8.17",
  "@typescript-eslint/eslint-plugin": "^6.13.1",
  "@typescript-eslint/parser": "^6.13.1",
  "@vitest/coverage-v8": "^1.0.4",
  "eslint": "^8.54.0",
  "eslint-plugin-complexity": "^1.13.0",
  "typescript": "^5.3.2",
  "vitest": "^1.0.4",
  "tsx": "^4.6.2",
  "@eslint/js": "^8.54.0"
}
```

## Directory Structure
```
creditrating/
├── src/
│   ├── client/          # Client library
│   ├── controllers/     # Express controllers
│   ├── services/        # Business logic
│   ├── models/          # TypeORM entities
│   ├── middleware/      # Express middleware
│   ├── types/           # TypeScript types
│   ├── utils/           # Utilities
│   ├── database/        # Database setup
│   └── index.ts         # Main entry point
├── test/
│   └── setup.ts
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── .env.example
└── .gitignore
```

## Self-verify

```bash
# Verify TypeScript compilation
npx tsc --noEmit

# Verify ESLint is configured correctly
npx eslint src --ext .ts

# Verify test setup
npm test

# Check that all directories exist
ls -la src/client src/controllers src/services src/models src/middleware src/types src/utils src/database

# Verify path aliases work
grep -r "@services\\|@types\\|@utils" tsconfig.json
```