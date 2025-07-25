# Phase 5a – Verification of UI Components & Pages (initial)

## Verification Steps

1. **Verify all component files exist**:
   ```bash
   # Layout components
   ls -la src/components/Layout/{Header,Sidebar,Footer}.tsx
   
   # Customer components
   ls -la src/components/CustomerSearch/{SearchBar,SearchResults}.tsx
   ls -la src/components/CustomerProfile/{ProfileHeader,AccountsList,Timeline}.tsx
   
   # Application components
   ls -la src/components/CreditApplication/{ApplicationWizard,ProductSelector,ApplicationForm}.tsx
   ls -la src/components/RiskAssessment/{RiskGauge,AssessmentDetails}.tsx
   
   # Dashboard components
   ls -la src/components/Dashboard/{MetricsCard,Charts}.tsx
   
   # Audit components
   ls -la src/components/AuditLog/{AuditTable,AuditFilters}.tsx
   
   # Pages
   ls -la src/app/auth/login/page.tsx
   ls -la src/app/\(authenticated\)/dashboard/page.tsx
   ls -la src/app/\(authenticated\)/customers/page.tsx
   ls -la src/app/\(authenticated\)/customers/\[id\]/page.tsx
   ls -la src/app/\(authenticated\)/applications/new/page.tsx
   ls -la src/app/\(authenticated\)/applications/\[id\]/page.tsx
   ls -la src/app/\(authenticated\)/security/users/page.tsx
   ls -la src/app/\(authenticated\)/audit/page.tsx
   ```

2. **Check cyberpunk theme implementation**:
   ```bash
   # Custom styles exist
   ls -la src/styles/cyberpunk.css
   
   # Neon colors and effects
   grep -r "neon\|glow\|shadow.*cyan\|shadow.*pink\|gradient" src/styles/
   grep -r "bg-gray-900\|bg-black\|dark:" src/components/
   
   # Dark mode is primary
   grep -r "dark.*mode.*default\|darkMode.*class" tailwind.config.ts
   ```

3. **Verify role-based UI elements**:
   ```bash
   # Navigation items filtered by role
   grep -r "role.*===.*SUPERVISOR" src/components/Layout/Sidebar.tsx
   grep -r "CUSTOMER_SERVICE.*BRANCH_MANAGER" src/components/Layout/
   
   # Security page restricted
   grep -r "SUPERVISOR" src/app/\(authenticated\)/security/
   ```

4. **Check responsive design**:
   ```bash
   # Responsive utilities used
   grep -r "sm:\|md:\|lg:\|xl:" src/components/ | wc -l | grep -E "^[5-9][0-9]|[1-9][0-9][0-9]"
   
   # Mobile menu implementation
   grep -r "useState.*menu\|mobile.*nav\|hamburger" src/components/Layout/
   ```

5. **Verify accessibility features**:
   ```bash
   # ARIA attributes
   grep -r 'aria-label\|aria-describedby\|aria-live' src/components/
   
   # Semantic HTML
   grep -r '<nav\|<main\|<aside\|<section\|<article' src/components/
   
   # Keyboard navigation
   grep -r "onKeyDown\|onKeyPress\|tabIndex" src/components/
   
   # Focus management
   grep -r "focus:\|focusVisible:" src/components/
   ```

6. **Check form integration**:
   ```bash
   # React Hook Form usage
   grep -r "useForm\|register\|handleSubmit" src/components/CreditApplication/
   grep -r "zodResolver\|z.object" src/components/
   ```

7. **Verify animations and transitions**:
   ```bash
   # Dashboard animations
   grep -r "animate\|transition\|duration" src/components/Dashboard/
   
   # Risk gauge animation
   grep -r "animate\|keyframes\|transition" src/components/RiskAssessment/RiskGauge.tsx
   ```

8. **Check humorous branch locations**:
   ```bash
   grep -r "Hell.*Cayman\|Springfield\|Nuclear" src/components/Layout/Footer.tsx
   ```

9. **Test component rendering**:
   ```bash
   npm run test -- src/components --run
   ```

10. **Verify state management**:
    ```bash
    # Zustand stores
    grep -r "create.*Store\|useStore" src/
    ls -la src/store/*.ts
    ```

11. **Check loading and error states**:
    ```bash
    grep -r "loading.*skeleton\|isLoading.*?" src/components/
    grep -r "error.*message\|ErrorBoundary" src/components/
    ```

12. **Build and type check**:
    ```bash
    npm run typecheck
    npm run build
    ```

13. **Verify all REQ implementations in UI**:
    ```bash
    # REQ-002: Search debouncing
    grep -r "debounce\|setTimeout.*search" src/components/CustomerSearch/
    
    # REQ-004: All credit products
    grep -r "loan.*mortgage.*auto.*card" src/components/CreditApplication/
    
    # REQ-008: Dark mode
    grep -r "dark.*mode\|theme.*dark" src/components/Layout/
    ```

14. **Verify all checklist items are marked complete**:
    ```bash
    ! grep -E "\[ \]" project-plans/initial/05-ui-components.md
    ```

## Outcome

If all verification steps pass, output:
✅ Phase 5 verification passed

Otherwise, list all failures:
❌ Phase 5 verification failed:
- [specific failure details]