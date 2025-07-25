# Phase 1a – Verification of Remove Existing Auth (security)

## Verification Steps

1. **Verify auth files are deleted**:
   ```bash
   # Should return nothing
   ls -la src/middleware/auth.ts 2>/dev/null && echo "❌ auth.ts still exists" || echo "✅ auth.ts removed"
   ls -la tests/utils/auth.ts 2>/dev/null && echo "❌ test auth.ts still exists" || echo "✅ test auth.ts removed"
   ```

2. **Verify no JWT references remain**:
   ```bash
   # Should return nothing
   grep -r "jsonwebtoken" src/ package.json && echo "❌ jsonwebtoken references found" || echo "✅ No jsonwebtoken"
   grep -r "AuthMiddleware" src/ && echo "❌ AuthMiddleware references found" || echo "✅ No AuthMiddleware"
   grep -r "JWT" src/config/ && echo "❌ JWT config found" || echo "✅ No JWT config"
   ```

3. **Verify mock auth endpoint removed**:
   ```bash
   # Should not find auth/login endpoint
   grep -r "auth/login" src/ && echo "❌ Mock auth endpoint found" || echo "✅ Mock auth removed"
   ```

4. **Verify tests have TODO comments**:
   ```bash
   # Should find TODO comments for re-enabling auth
   grep -r "TODO: Re-enable after security integration" tests/ | wc -l | \
     awk '{if($1>0) print "✅ Found " $1 " TODO comments"; else print "❌ No TODO comments found"}'
   ```

5. **Verify TypeScript compilation**:
   ```bash
   npm run typecheck && echo "✅ TypeScript compilation passed" || echo "❌ TypeScript errors"
   ```

6. **Verify build succeeds**:
   ```bash
   npm run build && echo "✅ Build successful" || echo "❌ Build failed"
   ```

7. **Check all checklist items**:
   ```bash
   grep -E "^\- \[x\]" project-plans/security/01-remove-existing-auth.md | wc -l | \
     awk '{if($1==8) print "✅ All 8 checklist items marked"; else print "❌ Only " $1 " of 8 items marked"}'
   ```

## Outcome

Run all verification steps. If any ❌ appears, the phase has failed and must be corrected.

If all checks show ✅, emit:
```
✅ Phase 1 verified: Existing auth successfully removed
```