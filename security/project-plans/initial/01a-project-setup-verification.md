# Phase 1a – Verification of Project Setup (security)

## Verification Steps

1. Check that all required files exist:
   ```bash
   ls -la package.json tsconfig.json vitest.config.ts eslint.config.js .gitignore docker-compose.yml Dockerfile
   ```

2. Verify folder structure:
   ```bash
   find src -type f | sort
   find tests -type f | sort
   ```

3. Check package.json has all required dependencies:
   ```bash
   grep -E '"express"|"typescript"|"vitest"|"eslint"|"winston"|"jsonwebtoken"|"bcrypt"|"sqlite3"|"typeorm"' package.json
   ```

4. Verify tsconfig.json has strict mode and path aliases:
   ```bash
   grep '"strict": true' tsconfig.json
   grep -A 10 '"paths"' tsconfig.json | grep -E '@controllers|@services|@models|@middleware|@utils|@config|@types|@client'
   ```

5. Check ESLint config has complexity rules:
   ```bash
   grep -E "'complexity':|'max-lines-per-function':|'max-depth':|'max-nested-callbacks':" eslint.config.js
   ```

6. Verify Docker configuration:
   ```bash
   grep -E 'mem_limit:|cpus:' docker-compose.yml
   grep -B2 -A2 '256m' docker-compose.yml
   grep -B2 -A2 '0.5' docker-compose.yml
   ```

7. Check all npm scripts exist:
   ```bash
   grep -E '"dev"|"build"|"start"|"test"|"typecheck"|"lint"|"test:coverage"' package.json
   ```

8. Run type checking:
   ```bash
   npm run typecheck
   ```

9. Run linting:
   ```bash
   npm run lint
   ```

10. Run tests:
    ```bash
    npm test
    ```

11. Verify logger is properly configured:
    ```bash
    grep -E "winston|createLogger|format\.|transports\." src/utils/logger.ts
    ```

12. Check that all checklist items in Phase 1 are marked as completed:
    ```bash
    grep -c "\[x\]" project-plans/initial/01-project-setup.md
    ```
    Should output: 16

## Outcome

If all checks pass, output:
```
✅ Phase 1 Project Setup verified successfully
```

If any check fails, output the specific failures:
```
❌ Phase 1 verification failed:
- [specific failure details]
```