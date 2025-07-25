# Phase 1a – Verification of Project Setup & Configuration (initial)

## Verification Steps

1. **Verify project structure exists**:
   ```bash
   ls -la package.json tsconfig.json next.config.js .eslintrc.json tailwind.config.ts
   ls -la src/app/layout.tsx src/app/page.tsx src/lib/env.ts
   ls -la docker/Dockerfile docker/docker-compose.yml
   ls -la .env.example vitest.config.ts playwright.config.ts
   ```

2. **Check TypeScript configuration**:
   ```bash
   grep -E '"strict":\s*true' tsconfig.json
   grep -E '"@' tsconfig.json | grep -E 'components|services|lib|types|utils'
   grep -E '"module":\s*"esnext"' tsconfig.json
   grep -E '"moduleResolution":\s*"bundler"' tsconfig.json
   ```

3. **Verify no CommonJS usage**:
   ```bash
   ! grep -r "require(" src/ --include="*.ts" --include="*.tsx"
   ! grep -r "module.exports" src/ --include="*.ts" --include="*.tsx"
   ! grep -r "__dirname" src/ --include="*.ts" --include="*.tsx"
   ! grep -r "__filename" src/ --include="*.ts" --include="*.tsx"
   ```

4. **Check package.json configuration**:
   ```bash
   grep -E '"type":\s*"module"' package.json
   grep -E '"next":\s*"14\.' package.json
   grep -E '"typescript":\s*"5\.' package.json
   grep -E '"@tanstack/react-table"' package.json
   grep -E '"zustand"' package.json
   grep -E '"react-hook-form"' package.json
   grep -E '"zod"' package.json
   grep -E '"recharts"' package.json
   grep -E '"@playwright/test"' package.json
   grep -E '"vitest"' package.json
   ```

5. **Verify scripts exist**:
   ```bash
   npm run --silent | grep -E "dev|build|start|lint|typecheck|test|test:e2e"
   ```

6. **Check Tailwind configuration**:
   ```bash
   grep -E "darkMode.*class" tailwind.config.ts
   grep -E "theme.*extend" tailwind.config.ts
   ```

7. **Verify Docker configuration**:
   ```bash
   grep -E "FROM.*node:20-alpine" docker/Dockerfile
   grep -E "WORKDIR" docker/Dockerfile
   grep -E "USER nodejs" docker/Dockerfile
   grep -E "HEALTHCHECK" docker/Dockerfile
   ```

8. **Check environment configuration**:
   ```bash
   grep -E "NEXT_PUBLIC_" .env.example
   grep -E "SECURITY_SERVICE_URL" .env.example
   grep -E "ACCOUNTS_SERVICE_URL" .env.example
   grep -E "CONSUMER_SERVICE_URL" .env.example
   grep -E "CREDITRATING_SERVICE_URL" .env.example
   grep -E "RISKASSESSMENT_SERVICE_URL" .env.example
   ```

9. **Run build and type checks**:
   ```bash
   npm run typecheck
   npm run lint
   npm run build
   ```

10. **Check for any TODO or incomplete setup**:
    ```bash
    ! grep -r "TODO" src/ --include="*.ts" --include="*.tsx"
    ! grep -r "NotYetImplemented" src/ --include="*.ts" --include="*.tsx"
    ```

11. **Verify all checklist items are marked complete**:
    ```bash
    ! grep -E "\[ \]" project-plans/initial/01-project-setup.md
    ```

## Outcome

If all verification steps pass, output:
✅ Phase 1 verification passed

Otherwise, list all failures:
❌ Phase 1 verification failed:
- [specific failure details]