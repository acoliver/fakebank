# FakeBank Customer Service Portal

## Summary of Objectives

The FakeBank Customer Service Portal is a modern React-based web application that serves as the unified interface for bank employees to manage customer accounts, process credit applications, and perform administrative tasks. This portal integrates with all existing FakeBank microservices (security, accounts, consumer, creditrating, riskassessment) to provide a comprehensive customer service platform with a cyberpunk-inspired aesthetic that demonstrates the capabilities of our data lineage analyzer.

## Key Requirements

- [REQ-001] **Authentication & Authorization**: Implement JWT-based authentication using the Security service client library with role-based access control for CUSTOMER_SERVICE, BRANCH_MANAGER, SUPERVISOR, and INFORMATION roles
- [REQ-002] **Customer Search**: Provide unified search functionality by customer ID, name, credit card number, or account number with partial result display and debouncing
- [REQ-003] **Customer Profile View**: Display comprehensive customer information including personal details, accounts, credit ratings, and historical data in a unified timeline view
- [REQ-004] **Credit Applications**: Support creation of credit applications for personal loans, mortgages, auto loans, and credit cards with draft/pending states and risk assessment integration
- [REQ-005] **Security Management**: Enable user management capabilities (search, create, update, delete, revoke) based on role permissions with SUPERVISOR-only access
- [REQ-006] **Audit Logging**: Implement comprehensive audit logging for all operations including login, searches, and data modifications with SQLite storage
- [REQ-007] **Role-Based UI**: Dynamically show/hide features based on user roles matching the authorization patterns of backend services
- [REQ-008] **Dark Mode**: Implement a cyberpunk-themed dark mode with neon accents as the primary theme
- [REQ-009] **Responsive Design**: Ensure full mobile responsiveness while maintaining desktop-first optimization
- [REQ-010] **Accessibility**: Implement WCAG 2.1 AA compliance without compromising the visual design
- [REQ-011] **Dashboard Metrics**: Display pre-populated statistics and real-time animations for visual appeal
- [REQ-012] **Branch Management**: Include humorous fake branch locations (e.g., "Hell, Grand Cayman", "Springfield Nuclear Plant Branch")
- [REQ-013] **Error Handling**: Implement graceful error handling with user-friendly messages and fallback states
- [REQ-014] **Docker Deployment**: Containerize the application with multi-stage builds following existing service patterns
- [REQ-015] **E2E Testing**: Implement Playwright-based end-to-end tests covering critical user journeys

## Pseudocode / High-Level Design

```typescript
// Application Architecture
NextApp {
  pages/
    - auth/login
    - dashboard
    - customers/[id]
    - customers/search
    - applications/new
    - applications/[id]
    - security/users
    - audit/logs
  
  components/
    - Layout (role-aware navigation)
    - CustomerSearch (unified search)
    - CustomerProfile (timeline view)
    - CreditApplication (multi-step wizard)
    - RiskGauge (animated visualization)
    - AuditTrail (activity log)
  
  services/
    - AuthService (JWT management)
    - CustomerService (aggregate data)
    - ApplicationService (credit apps)
    - AuditService (logging)
  
  lib/
    - SecurityClient (from ../security)
    - AccountsClient (from ../accounts)
    - ConsumerClient (from ../consumer)
    - CreditRatingClient (from ../creditrating)
    - RiskAssessmentClient (from ../riskassessment)
}

// Data Flow
1. Employee logs in → SecurityClient.authenticate()
2. Dashboard loads → Aggregate metrics from all services
3. Customer search → ConsumerClient.search() + AccountsClient.findByAccountNumber()
4. Credit application → RiskAssessmentClient.createAssessment()
5. All actions → AuditService.log()
```

## Restrictions & Constraints

- **Technology Stack**:
  - Use Next.js 14 with App Router, TypeScript 5.x, React 18
  - Use Tailwind CSS with shadcn/ui components
  - Use Zustand for state management
  - Use React Hook Form with Zod validation
  - Use TanStack Table for data grids
  - Use Recharts for visualizations
  - Use SQLite for audit logs (NOT PostgreSQL)
  - Use Playwright for E2E testing

- **Coding Standards**:
  - Follow TYPESCRIPT_STANDARDS.md strictly
  - Use ESM modules only (NO CommonJS conversion)
  - Use path aliases (@components, @services, etc.)
  - NO use of `any` type
  - Explicit return types for all functions
  - Proper error handling with unknown types

- **Architecture Constraints**:
  - Server-side render auth pages for security
  - Client-side render dynamic content
  - Use existing service client libraries (do not reimplement)
  - Match existing service patterns for consistency
  - Implement proper graceful shutdown
  - Use environment-based configuration

- **Security Requirements**:
  - Never store JWT tokens in localStorage
  - Use httpOnly cookies for token storage
  - Implement CSRF protection
  - Validate all inputs on both client and server
  - Sanitize all user-generated content

- **UI/UX Requirements**:
  - Primary theme must be dark mode with cyberpunk aesthetic
  - Use neon colors sparingly for accents
  - Maintain high contrast for accessibility
  - Implement loading states for all async operations
  - Show progress animations for multi-step processes

## Performance Targets

- [PERF-001] Initial page load: < 3 seconds on 3G connection
- [PERF-002] Search debounce: 300ms delay before API calls
- [PERF-003] Dashboard metrics: Animate over 1-2 seconds for visual appeal
- [PERF-004] Audit log queries: Return < 500ms for date-range queries
- [PERF-005] Memory usage: Client-side state < 50MB