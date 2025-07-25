# Phase 1 – Project Setup and Structure (initial)

## Goal
Initialize the project structure, configure TypeScript following @docs/TYPESCRIPT_STANDARDS.md, set up strict ESLint rules with complexity checking, and create the base directory layout for the customer microservice.

## Deliverables
- [ ] `/package.json` with all required dependencies
- [ ] `/tsconfig.json` with strict TypeScript configuration and path aliases per @docs/TYPESCRIPT_STANDARDS.md
- [ ] `/.eslintrc.json` with strict TypeScript rules, no-any enforcement, and complexity plugin (error >20, warn >10)
- [ ] `/vitest.config.ts` for test configuration
- [ ] `/src/` directory structure:
  - [ ] `/src/index.ts` - Application entry point (stub)
  - [ ] `/src/config/` - Configuration management
  - [ ] `/src/controllers/` - REST controllers
  - [ ] `/src/services/` - Business logic
  - [ ] `/src/models/` - Database models
  - [ ] `/src/middleware/` - Express middleware
  - [ ] `/src/utils/` - Utility functions
  - [ ] `/src/types/` - TypeScript interfaces
  - [ ] `/src/client/` - Client library code
  - [ ] `/src/shared/` - Shared types for client/server
- [ ] `/tests/` directory structure matching src
- [ ] `/.dockerignore` file
- [ ] `/.gitignore` file
- [ ] `/docker-compose.yml` with service definition and resource limits

## Checklist (implementer)
- [ ] Initialize npm project with TypeScript
- [ ] Install all required dependencies (express, typeorm, sqlite3, winston, etc.)
- [ ] Install ESLint plugins: @typescript-eslint/parser, @typescript-eslint/eslint-plugin, eslint-plugin-complexity
- [ ] Configure TypeScript with strict mode and path aliases following @docs/TYPESCRIPT_STANDARDS.md
- [ ] Set up ESLint with:
  - [ ] @typescript-eslint/no-any rule set to "error"
  - [ ] @typescript-eslint/explicit-function-return-type set to "error"
  - [ ] complexity rule: error >20, warn >10
  - [ ] No eslint-disable comments allowed
- [ ] Configure Vitest with TypeScript support
- [ ] Create all directory structures
- [ ] Create Docker configuration files
- [ ] Verify all configuration files are valid

## Self-verify
```bash
# Verify package.json exists and has dependencies
cat package.json | grep -E '"express"|"typeorm"|"vitest"'

# Verify TypeScript configuration
npx tsc --noEmit

# Verify ESLint configuration
npx eslint --version

# Verify no-any rule is configured
grep -E '"@typescript-eslint/no-any".*"error"' .eslintrc.json

# Verify complexity rule is configured
grep -E '"complexity".*\[.*"error".*20.*10.*\]' .eslintrc.json

# Verify directory structure
find src -type d | sort

# Verify Docker files exist
ls -la docker-compose.yml .dockerignore

# Test that project builds
npm run build || echo "Build script not yet defined"
```