# Phase 1 – Project Setup (security)

## Goal

Initialize the TypeScript project with all necessary dependencies, configuration files, and basic folder structure for the security microservice.

## Deliverables

- `package.json` with all required dependencies
- `tsconfig.json` with path aliases configured
- `vitest.config.ts` for test configuration
- `eslint.config.js` matching consumer service standards
- `.gitignore` file
- `docker-compose.yml` with resource limits
- `Dockerfile` for containerization
- Basic folder structure:
  - `src/` directory
  - `src/index.ts` entry point
  - `src/config/index.ts` for configuration
  - `src/utils/logger.ts` for Winston setup
  - `tests/` directory
  - `tests/setup.ts` for test configuration

## Checklist (implementer)

- [ ] Create package.json with all dependencies
- [ ] Create tsconfig.json with strict mode and path aliases
- [ ] Create vitest.config.ts
- [ ] Create eslint.config.js with complexity rules
- [ ] Create .gitignore
- [ ] Create docker-compose.yml with resource limits
- [ ] Create Dockerfile
- [ ] Create src folder structure
- [ ] Create basic index.ts that starts a server
- [ ] Create config module with environment variables
- [ ] Create Winston logger utility
- [ ] Create test setup file
- [ ] Verify npm install succeeds
- [ ] Verify npm run typecheck passes
- [ ] Verify npm run lint passes
- [ ] Verify npm test runs (even with no tests)

## Self-verify

Run these commands to verify setup:
```bash
npm install
npm run typecheck
npm run lint
npm test
```

## Implementation Notes

- Use Node.js 20+ and TypeScript 5+
- Configure path aliases: @controllers, @services, @models, @middleware, @utils, @config, @types, @client
- Include scripts: dev, build, start, test, typecheck, lint, test:coverage
- Use the same ESLint configuration as consumer service
- Set up Docker with memory limit of 256MB and CPU limit of 0.5