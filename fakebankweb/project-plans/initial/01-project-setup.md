# Phase 1 – Project Setup & Configuration (initial)

## Goal

Initialize the Next.js 14 project with TypeScript, configure the development environment, set up the build system, and establish the foundational project structure following FakeBank architectural patterns.

## Deliverables

- **package.json** with all required dependencies and scripts
- **tsconfig.json** with strict TypeScript configuration and path aliases
- **next.config.js** with ESM configuration and security headers
- **.eslintrc.json** with TypeScript rules matching other services
- **tailwind.config.ts** with custom theme for cyberpunk aesthetic
- **src/app/layout.tsx** root layout with providers
- **src/app/page.tsx** placeholder homepage
- **src/lib/env.ts** environment configuration with validation
- **docker/** directory with Dockerfile and docker-compose.yml
- **.env.example** with all required environment variables
- **vitest.config.ts** for unit testing
- **playwright.config.ts** for E2E testing

## Checklist (implementer)

- [ ] Initialize Next.js 14 project with TypeScript and App Router
- [ ] Configure TypeScript with strict mode and path aliases
- [ ] Install and configure Tailwind CSS with shadcn/ui
- [ ] Set up Zustand for state management
- [ ] Configure React Hook Form and Zod
- [ ] Install TanStack Table and Recharts
- [ ] Set up ESLint and Prettier with FakeBank standards
- [ ] Create environment configuration with validation
- [ ] Set up Docker configuration with multi-stage build
- [ ] Configure Vitest for unit testing
- [ ] Configure Playwright for E2E testing
- [ ] Create basic layout and homepage placeholders
- [ ] Verify all tools and builds work correctly

## Self-verify

```bash
# Type checking passes
npm run typecheck

# Linting passes
npm run lint

# Development server starts
npm run dev

# Production build succeeds
npm run build

# Tests run (should pass with no tests)
npm run test

# Docker build succeeds
docker build -t fakebankweb:latest -f docker/Dockerfile .

# Verify ESM imports work
grep -r "require(" src/ || echo "✓ No CommonJS requires found"
grep -r "module.exports" src/ || echo "✓ No CommonJS exports found"
```

## End note

Proceed to Phase 1a verification.