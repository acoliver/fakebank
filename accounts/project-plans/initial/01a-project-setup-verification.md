# Phase 1a – Verification of Project Setup and Structure (accounts)

## Verification Steps

1. **Check package.json exists and contains required dependencies**
   ```bash
   test -f package.json || echo "❌ package.json missing"
   grep -q "express" package.json || echo "❌ express dependency missing"
   grep -q "typeorm" package.json || echo "❌ typeorm dependency missing"
   grep -q "winston" package.json || echo "❌ winston dependency missing"
   grep -q "typescript" package.json || echo "❌ typescript devDependency missing"
   grep -q "vitest" package.json || echo "❌ vitest devDependency missing"
   grep -q "@typescript-eslint/parser" package.json || echo "❌ TypeScript ESLint parser missing"
   grep -q "eslint-plugin-complexity" package.json || echo "❌ complexity plugin missing"
   ```

2. **Verify TypeScript configuration**
   ```bash
   test -f tsconfig.json || echo "❌ tsconfig.json missing"
   grep -q '"strict": true' tsconfig.json || echo "❌ TypeScript strict mode not enabled"
   grep -q '"noImplicitAny": true' tsconfig.json || echo "❌ noImplicitAny not enabled"
   grep -q '@models' tsconfig.json || echo "❌ Path aliases not configured"
   grep -q '@services' tsconfig.json || echo "❌ @services alias missing"
   grep -q '@middleware' tsconfig.json || echo "❌ @middleware alias missing"
   ```

3. **Verify ESLint configuration with complexity rules**
   ```bash
   test -f .eslintrc.js || test -f .eslintrc.json || echo "❌ ESLint config missing"
   # Check for complexity rule configuration
   grep -q "complexity" .eslintrc.* || echo "❌ Complexity rule not configured"
   # Verify the specific thresholds
   grep -E "complexity.*10.*warn|complexity.*20.*error" .eslintrc.* || echo "❌ Complexity thresholds incorrect (should be >10 warn, >20 error)"
   # Check for no-any rule
   grep -q "@typescript-eslint/no-explicit-any" .eslintrc.* || echo "❌ no-explicit-any rule not configured"
   ```

4. **Check directory structure**
   ```bash
   for dir in src src/models src/services src/middleware src/controllers src/routes src/utils src/types src/config test test/unit test/integration test/fixtures scripts; do
     test -d "$dir" || echo "❌ Directory missing: $dir"
   done
   ```

5. **Verify Docker configuration**
   ```bash
   test -f Dockerfile || echo "❌ Dockerfile missing"
   test -f docker-compose.yml || echo "❌ docker-compose.yml missing"
   grep -q "256m\|512m" docker-compose.yml || echo "❌ Memory limits not set in docker-compose.yml"
   grep -q "cpus.*0.5\|cpus.*1.0" docker-compose.yml || echo "❌ CPU limits not set in docker-compose.yml"
   ```

6. **Check npm scripts**
   ```bash
   grep -q '"build":' package.json || echo "❌ build script missing"
   grep -q '"dev":' package.json || echo "❌ dev script missing"
   grep -q '"test":' package.json || echo "❌ test script missing"
   grep -q '"lint":' package.json || echo "❌ lint script missing"
   grep -q '"typecheck":' package.json || echo "❌ typecheck script missing"
   ```

7. **Run type checking**
   ```bash
   npm run typecheck || echo "❌ TypeScript compilation failed"
   ```

8. **Run linting**
   ```bash
   npm run lint || echo "❌ ESLint check failed"
   ```

9. **Test Docker build**
   ```bash
   docker build -t fakebank-accounts:verification . || echo "❌ Docker build failed"
   ```

10. **Verify .gitignore**
    ```bash
    test -f .gitignore || echo "❌ .gitignore missing"
    grep -q "node_modules" .gitignore || echo "❌ node_modules not in .gitignore"
    grep -q "dist" .gitignore || echo "❌ dist not in .gitignore"
    grep -q ".env" .gitignore || echo "❌ .env not in .gitignore"
    ```

## Outcome

If all verification steps pass without any ❌ errors:
```
✅ Phase 1 - Project Setup completed successfully
```

Otherwise, list each failure found during verification.