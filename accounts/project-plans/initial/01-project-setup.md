# Phase 1 – Project Setup and Structure (accounts)

## Goal

Initialize the TypeScript project with strict configuration, set up ESLint with complexity rules matching the consumer service, create the directory structure, and configure Docker for containerized deployment.

## Deliverables

- `package.json` with all required dependencies and scripts
- `tsconfig.json` with strict TypeScript configuration and path aliases
- `.eslintrc.js` with complexity rules (>10 warn, >20 error) and no-any enforcement
- `.prettierrc` for consistent code formatting
- `.gitignore` for Node.js projects
- `Dockerfile` for containerized deployment
- `docker-compose.yml` with resource limits
- Directory structure:
  - `src/` - Source code root
  - `src/models/` - TypeORM entities
  - `src/services/` - Business logic
  - `src/middleware/` - Express middleware
  - `src/controllers/` - Route handlers
  - `src/routes/` - API route definitions
  - `src/utils/` - Utility functions
  - `src/types/` - TypeScript type definitions
  - `src/config/` - Configuration management
  - `test/` - Test files
  - `test/unit/` - Unit tests
  - `test/integration/` - Integration tests
  - `test/fixtures/` - Test data
  - `scripts/` - Utility scripts

## Checklist (implementer)

- [ ] Initialize npm project with `npm init -y`
- [ ] Install production dependencies:
  - [ ] express @types/express
  - [ ] typeorm sqlite3 reflect-metadata
  - [ ] winston
  - [ ] joi (for validation)
  - [ ] helmet cors compression
  - [ ] express-rate-limit (for future use)
  - [ ] swagger-ui-express @types/swagger-ui-express
  - [ ] date-fns (for date calculations)
- [ ] Install development dependencies:
  - [ ] typescript @types/node
  - [ ] vitest @vitest/coverage-v8
  - [ ] @faker-js/faker (for test data)
  - [ ] nodemon ts-node
  - [ ] eslint @typescript-eslint/parser @typescript-eslint/eslint-plugin
  - [ ] eslint-plugin-complexity
  - [ ] prettier eslint-config-prettier
  - [ ] supertest @types/supertest
  - [ ] msw (for mocking HTTP requests)
- [ ] Configure TypeScript with strict mode and path aliases
- [ ] Configure ESLint with complexity rules from consumer service
- [ ] Set up npm scripts (build, dev, test, lint, typecheck)
- [ ] Create all directories
- [ ] Configure Docker with multi-stage build
- [ ] Create docker-compose.yml with resource limits
- [ ] Add .gitignore for Node.js

## Self-verify

```bash
# Verify TypeScript configuration
npx tsc --noEmit

# Verify ESLint configuration
npx eslint --version
npx eslint src --ext .ts

# Verify project structure
ls -la src/models src/services src/middleware src/controllers src/routes src/utils src/types src/config
ls -la test/unit test/integration test/fixtures scripts

# Test npm scripts
npm run typecheck
npm run lint

# Verify Docker builds
docker build -t fakebank-accounts:test .
```

## Continue to Phase 2

After completing all checklist items and self-verification, proceed to Phase 2 - Stub Scaffolding.