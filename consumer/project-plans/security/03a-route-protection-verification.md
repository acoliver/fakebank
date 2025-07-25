# Phase 3a – Verification of Route Protection (security)

## Verification Steps

1. **Verify middleware import**:
   ```bash
   grep -q "import.*SecurityAuthMiddleware.*from.*securityAuth" src/index.ts && echo "✅ Middleware imported" || echo "❌ Middleware not imported"
   ```

2. **Verify route protection count**:
   ```bash
   # Should have at least 7 protected routes
   count=$(grep -c "SecurityAuthMiddleware" src/index.ts)
   if [ $count -ge 7 ]; then
     echo "✅ Found $count protected routes"
   else
     echo "❌ Only $count routes protected (need at least 7)"
   fi
   ```

3. **Verify specific route permissions**:
   ```bash
   # Check health is unprotected
   grep -B2 "/health" src/index.ts | grep -q "SecurityAuthMiddleware" && echo "❌ Health endpoint wrongly protected" || echo "✅ Health unprotected"
   
   # Check purge requires SUPERVISOR
   grep -B5 -A5 "/purge" src/index.ts | grep -q "SUPERVISOR" && echo "✅ Purge restricted to SUPERVISOR" || echo "❌ Purge not properly restricted"
   
   # Check search allows any role
   grep -B5 "/search" src/index.ts | grep -v "requiredRole" | grep -q "SecurityAuthMiddleware" && echo "✅ Search allows any auth" || echo "❌ Search incorrectly restricted"
   ```

4. **Verify SSN update protection**:
   ```bash
   # Check CustomerService has role check for SSN
   grep -A10 -B10 "ssn" src/services/CustomerService.ts | grep -q "SUPERVISOR" && echo "✅ SSN protection implemented" || echo "❌ SSN not protected"
   
   # Check for user/role parameter in update method
   grep -E "update.*user|update.*role" src/services/CustomerService.ts && echo "✅ Update method accepts user context" || echo "❌ Update missing user context"
   ```

5. **Verify no old role names**:
   ```bash
   # Should not find viewer/editor
   if grep -r "viewer\|editor" src/ --exclude-dir=node_modules 2>/dev/null; then
     echo "❌ Old role names still present"
   else
     echo "✅ No old role names found"
   fi
   ```

6. **Verify proper role usage**:
   ```bash
   # Should find new role names
   grep -r "CUSTOMER_SERVICE\|BRANCH_MANAGER\|SUPERVISOR\|INFORMATION" src/ | wc -l | \
     awk '{if($1>5) print "✅ New roles in use (" $1 " references)"; else print "❌ New roles not properly used"}'
   ```

7. **Verify TypeScript compilation**:
   ```bash
   npm run typecheck && echo "✅ TypeScript passes" || echo "❌ TypeScript errors"
   ```

8. **Verify build**:
   ```bash
   npm run build && echo "✅ Build successful" || echo "❌ Build failed"
   ```

9. **Check checklist completion**:
   ```bash
   grep -E "^\- \[x\]" project-plans/security/03-route-protection.md | wc -l | \
     awk '{if($1==8) print "✅ All 8 checklist items marked"; else print "❌ Only " $1 " of 8 items marked"}'
   ```

10. **Verify REQ-003 implementation**:
    ```bash
    # Check role mapping is correct
    echo "Checking role-based access implementation..."
    grep -q "INFORMATION.*read" src/middleware/securityAuth.ts 2>/dev/null && echo "  ✅ INFORMATION = read-only" || echo "  ⚠️  Role mapping in middleware"
    grep -q "SUPERVISOR.*purge" src/index.ts && echo "  ✅ SUPERVISOR can purge" || echo "  ❌ Purge permission wrong"
    ```

## Outcome

Run all verification steps. If any ❌ appears, the phase has failed and must be corrected.

If all checks show ✅, emit:
```
✅ Phase 3 verified: Routes successfully protected with security service roles
```