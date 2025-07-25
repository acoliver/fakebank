# Phase 5 – UI Components & Pages (initial)

## Goal

Implement all React components and pages with the cyberpunk aesthetic, including the dashboard, customer search, credit applications, and audit views with proper role-based visibility.

## Deliverables

- **src/components/Layout/Header.tsx** - Navigation header with user info and dark mode
- **src/components/Layout/Sidebar.tsx** - Role-aware navigation sidebar
- **src/components/Layout/Footer.tsx** - Footer with fake branch info
- **src/components/CustomerSearch/SearchBar.tsx** - Unified search with debouncing
- **src/components/CustomerSearch/SearchResults.tsx** - Results display with partial matches
- **src/components/CustomerProfile/ProfileHeader.tsx** - Customer info header
- **src/components/CustomerProfile/AccountsList.tsx** - Customer accounts display
- **src/components/CustomerProfile/Timeline.tsx** - Customer interaction timeline
- **src/components/CreditApplication/ApplicationWizard.tsx** - Multi-step application form
- **src/components/CreditApplication/ProductSelector.tsx** - Credit product selection
- **src/components/CreditApplication/ApplicationForm.tsx** - Dynamic form by product type
- **src/components/RiskAssessment/RiskGauge.tsx** - Animated risk score visualization
- **src/components/RiskAssessment/AssessmentDetails.tsx** - Risk factors display
- **src/components/Dashboard/MetricsCard.tsx** - Animated metric displays
- **src/components/Dashboard/Charts.tsx** - Dashboard visualizations
- **src/components/AuditLog/AuditTable.tsx** - Audit log viewer
- **src/components/AuditLog/AuditFilters.tsx** - Date and action filters
- **src/components/ui/** - shadcn/ui components with cyberpunk theme
- **src/app/(authenticated)/layout.tsx** - Authenticated app layout
- **src/app/(authenticated)/dashboard/page.tsx** - Main dashboard
- **src/app/(authenticated)/customers/page.tsx** - Customer search page
- **src/app/(authenticated)/customers/[id]/page.tsx** - Customer profile page
- **src/app/(authenticated)/applications/new/page.tsx** - New application page
- **src/app/(authenticated)/applications/[id]/page.tsx** - Application details page
- **src/app/(authenticated)/security/users/page.tsx** - User management (SUPERVISOR only)
- **src/app/(authenticated)/audit/page.tsx** - Audit log viewer
- **src/app/auth/login/page.tsx** - Login page with cyberpunk design
- **src/styles/cyberpunk.css** - Custom cyberpunk theme styles

## Checklist (implementer)

- [ ] Implement layout components with role-based navigation [REQ-007]
- [ ] Create customer search with debouncing and partial results [REQ-002]
- [ ] Build customer profile with timeline view [REQ-003]
- [ ] Implement credit application wizard for all products [REQ-004]
- [ ] Add animated risk gauge visualization [REQ-004]
- [ ] Create security management UI for supervisors [REQ-005]
- [ ] Build audit log viewer with filters [REQ-006]
- [ ] Implement cyberpunk dark theme with neon accents [REQ-008]
- [ ] Ensure all components are mobile responsive [REQ-009]
- [ ] Add keyboard navigation and ARIA labels [REQ-010]
- [ ] Create animated dashboard with metrics [REQ-011]
- [ ] Add humorous fake branch locations [REQ-012]
- [ ] Implement loading and error states [REQ-013]
- [ ] Set up Zustand stores for global state
- [ ] Integrate React Hook Form for all forms
- [ ] Add proper TypeScript types for all components

## Self-verify

```bash
# Run component tests
npm run test -- src/components

# Check all component files exist
find src/components -name "*.tsx" | wc -l | grep -E "^[2-9][0-9]"
find src/app -name "page.tsx" | wc -l | grep -E "^[8-9]|1[0-9]"

# Verify cyberpunk theme
grep -r "neon\|glow\|cyberpunk" src/styles/
grep -r "dark:" src/components/ | wc -l | grep -E "^[1-9]"

# Check role-based components
grep -r "SUPERVISOR.*only\|role.*===" src/components/
grep -r "CUSTOMER_SERVICE\|BRANCH_MANAGER" src/components/Layout/

# Verify mobile responsive classes
grep -r "sm:\|md:\|lg:" src/components/ | wc -l | grep -E "^[1-9][0-9]"

# Check accessibility
grep -r "aria-\|role=" src/components/ | wc -l | grep -E "^[1-9][0-9]"
grep -r "onKeyDown\|onKeyPress" src/components/

# Build succeeds
npm run build
```

## End note

Proceed to Phase 5a verification.