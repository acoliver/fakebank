# Phase 1a – Verification of Project Setup (initial)

## Verification Steps

1. Check package.json exists and contains all required dependencies:
   ```bash
   test -f package.json || echo "❌ package.json missing"
   grep -q '"express"' package.json || echo "❌ express missing"
   grep -q '"typeorm"' package.json || echo "❌ typeorm missing"
   grep -q '"sqlite3"' package.json || echo "❌ sqlite3 missing"
   grep -q '"winston"' package.json || echo "❌ winston missing"
   grep -q '"vitest"' package.json || echo "❌ vitest missing"
   grep -q '"@typescript-eslint/parser"' package.json || echo "❌ @typescript-eslint/parser missing"
   grep -q '"eslint-plugin-complexity"' package.json || echo "❌ eslint-plugin-complexity missing"
   ```

2. Verify TypeScript configuration follows standards:
   ```bash
   test -f tsconfig.json || echo "❌ tsconfig.json missing"
   grep -q '"strict": true' tsconfig.json || echo "❌ strict mode not enabled"
   grep -q '"@services' tsconfig.json || echo "❌ path aliases not configured"
   grep -q '"@types' tsconfig.json || echo "❌ @types alias missing"
   grep -q '"@utils' tsconfig.json || echo "❌ @utils alias missing"
   ```

3. Verify ESLint configuration is strict:
   ```bash
   test -f .eslintrc.json || echo "❌ .eslintrc.json missing"
   grep -q '"@typescript-eslint/no-any".*"error"' .eslintrc.json || echo "❌ no-any rule not set to error"
   grep -q '"@typescript-eslint/explicit-function-return-type".*"error"' .eslintrc.json || echo "❌ explicit-function-return-type not set to error"
   grep -q '"complexity".*\[.*"error".*20' .eslintrc.json || echo "❌ complexity rule not configured correctly"
   ```

4. Check for forbidden patterns:
   ```bash
   # Check for eslint-disable comments (should find none)
   grep -r "eslint-disable" src/ 2>/dev/null && echo "❌ Found eslint-disable comments" || echo "✅ No eslint-disable found"
   ```

5. Verify directory structure:
   ```bash
   for dir in src src/config src/controllers src/services src/models src/middleware src/utils src/types src/client src/shared tests; do
     test -d "$dir" || echo "❌ Directory $dir missing"
   done
   ```

6. Verify Docker configuration:
   ```bash
   test -f docker-compose.yml || echo "❌ docker-compose.yml missing"
   test -f .dockerignore || echo "❌ .dockerignore missing"
   grep -q 'mem_limit' docker-compose.yml || echo "❌ Memory limits not configured in docker-compose.yml"
   grep -q 'cpus' docker-compose.yml || echo "❌ CPU limits not configured in docker-compose.yml"
   ```

7. Run TypeScript compilation check:
   ```bash
   npx tsc --noEmit || echo "❌ TypeScript compilation failed"
   ```

8. Verify all checklist items are marked complete:
   ```bash
   unchecked=$(grep -c '\[ \]' project-plans/initial/01-project-setup.md)
   if [ "$unchecked" -gt 0 ]; then
     echo "❌ Found $unchecked unchecked items in Phase 1"
   fi
   ```

## Outcome
If all checks pass, emit: ✅ Phase 1 verification complete
Otherwise, list all ❌ failures found above.