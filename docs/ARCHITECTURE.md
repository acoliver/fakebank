# FakeBank Architecture Guide

Detailed technical architecture of the FakeBank microservices demonstration system.

⚠️ **IMPORTANT: This architecture is designed for data lineage testing only. DO NOT use as a reference for production systems.**

## Table of Contents

1. [System Overview](#system-overview)
2. [Service Architecture](#service-architecture)
3. [Data Flow](#data-flow)
4. [Technology Stack](#technology-stack)
5. [Security Architecture](#security-architecture)
6. [Database Design](#database-design)
7. [Integration Patterns](#integration-patterns)
8. [Deployment Architecture](#deployment-architecture)
9. [Monitoring and Observability](#monitoring-and-observability)

## System Overview

FakeBank is a distributed microservices architecture demonstrating:
- Service-to-service communication patterns
- Data lineage tracking across services
- JWT-based authentication and authorization
- Event-driven data synchronization
- RESTful API design patterns

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        External Clients                              │
│                    (Web Portal, Mobile Apps)                         │
└─────────────────────────────────────┬───────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         API Gateway Layer                            │
│                    (Not implemented - direct access)                 │
└─────────────────────────────────────┬───────────────────────────────┘
                                      │
        ┌─────────────────────────────┴───────────────────────────────┐
        │                                                             │
        ▼                                                             ▼
┌───────────────┐  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐
│   Security    │  │   Consumer    │  │   Accounts    │  │ Credit Rating │
│   Service     │  │   Service     │  │   Service     │  │   Service     │
│  Port: 3001   │  │  Port: 3000   │  │  Port: 3002   │  │  Port: 3003   │
└───────┬───────┘  └───────┬───────┘  └───────┬───────┘  └───────┬───────┘
        │                  │                  │                  │
        └──────────────────┴──────────────────┴──────────────────┘
                                      │
                           ┌──────────┴──────────┐
                           │                     │
                           ▼                     ▼
                  ┌───────────────┐     ┌───────────────┐
                  │     Risk      │     │   FakeBank    │
                  │  Assessment   │     │   Web Portal  │
                  │   Service     │     │  Port: 3004   │
                  │  Port: 3009   │     └───────────────┘
                  └───────────────┘
```

## Service Architecture

### 1. Security Service (Port 3001)

**Purpose**: Central authentication and authorization authority

**Key Components**:
- JWT token generation and validation
- User management with RBAC
- Token refresh mechanism
- Password hashing with bcrypt

**Database**: SQLite
- Tables: users, sessions
- Indexes: username, user_id

### 2. Consumer Service (Port 3000)

**Purpose**: Customer data management and PII handling

**Key Components**:
- Customer CRUD operations
- SSN encryption (AES-256)
- Soft delete functionality
- Search with SSN masking

**Database**: SQLite
- Tables: customers
- Indexes: email, ssn_encrypted, deleted_at

### 3. Accounts Service (Port 3002)

**Purpose**: Banking account management and transaction history

**Key Components**:
- Multi-account type support
- Account snapshot history
- Balance tracking
- Integration with Consumer Service

**Database**: SQLite
- Tables: accounts, account_snapshots
- Indexes: account_number, consumer_id, statement_date

### 4. Credit Rating Service (Port 3003)

**Purpose**: Credit scoring and history simulation

**Key Components**:
- FICO-like scoring algorithm
- Soft/hard credit inquiries
- Credit history generation
- Public records tracking

**Database**: SQLite
- Tables: consumers, accounts, inquiries, public_records, employment
- Indexes: ssn, consumer_id, inquiry_date

### 5. Risk Assessment Service (Port 3009)

**Purpose**: Loan and credit risk evaluation

**Key Components**:
- Multi-factor risk scoring
- Product-specific assessments
- Integration with Credit Rating
- Assessment caching

**Database**: SQLite
- Tables: risk_assessments
- Indexes: consumer_id, assessment_date

### 6. FakeBank Web Portal (Port 3004)

**Purpose**: Customer service interface

**Key Components**:
- Next.js 14 with App Router
- React Server Components
- Zustand state management
- shadcn/ui components

**Database**: SQLite (audit logs only)
- Tables: audit_logs
- Indexes: user_id, timestamp, action

## Data Flow

### Customer Account Creation Flow

```
1. CSR logs in via Web Portal
   └─> Security Service (authenticate)
       └─> Return JWT token

2. CSR creates new customer
   └─> Consumer Service (create customer)
       └─> Encrypt SSN
       └─> Generate customer ID
       └─> Return customer data

3. CSR creates account for customer
   └─> Accounts Service (create account)
       └─> Verify customer exists (Consumer Service)
       └─> Generate account number
       └─> Create initial snapshot
       └─> Return account data

4. System generates credit profile
   └─> Credit Rating Service (generate profile)
       └─> Create credit history
       └─> Calculate initial score
       └─> Return credit data
```

### Credit Application Flow

```
1. CSR initiates credit application
   └─> Web Portal (create application)

2. Retrieve customer data
   └─> Consumer Service (get customer)

3. Retrieve account history
   └─> Accounts Service (get accounts)

4. Perform credit check
   └─> Credit Rating Service (hard pull)
       └─> Record inquiry
       └─> Return credit report

5. Assess risk
   └─> Risk Assessment Service (evaluate)
       └─> Analyze credit data
       └─> Calculate risk score
       └─> Return assessment

6. Decision and audit
   └─> Web Portal (record decision)
       └─> Create audit log entry
```

## Technology Stack

### Backend Services
- **Runtime**: Node.js 20.x
- **Framework**: Express.js 4.x
- **Language**: TypeScript 5.x
- **Database**: SQLite 3.x
- **ORM**: TypeORM (Credit Rating, Security)
- **Authentication**: JWT (jsonwebtoken)
- **Validation**: Zod
- **Testing**: Vitest
- **Logging**: Winston

### Web Portal
- **Framework**: Next.js 14
- **UI Library**: React 18
- **Styling**: Tailwind CSS
- **Components**: shadcn/ui
- **State**: Zustand
- **Forms**: React Hook Form
- **Tables**: TanStack Table
- **Testing**: Vitest, Playwright

### Development Tools
- **Package Manager**: npm
- **Build Tool**: TypeScript Compiler
- **Linting**: ESLint
- **Formatting**: Prettier
- **Containerization**: Docker

## Security Architecture

### Authentication Flow

```
┌──────────┐     ┌──────────┐     ┌──────────┐
│  Client  │────>│   Login  │────>│ Security │
│          │     │  Request │     │ Service  │
└──────────┘     └──────────┘     └────┬─────┘
                                        │
                                        ▼
                                  ┌──────────┐
                                  │ Validate │
                                  │   User   │
                                  └────┬─────┘
                                       │
                                       ▼
                                  ┌──────────┐
                                  │ Generate │
                                  │   JWT    │
                                  └────┬─────┘
                                       │
                                       ▼
┌──────────┐     ┌──────────┐     ┌──────────┐
│  Client  │<────│   JWT    │<────│  Return  │
│          │     │  Token   │     │  Token   │
└──────────┘     └──────────┘     └──────────┘
```

### Authorization Model

- **Role-Based Access Control (RBAC)**
  - SUPERVISOR: Full system access
  - BRANCH_MANAGER: Approve/decline applications
  - CUSTOMER_SERVICE: Create applications, view data
  - INFORMATION: Read-only access

### Security Measures

⚠️ **Demo-only security (NOT for production)**:
- Simplified JWT implementation
- Basic rate limiting
- Hardcoded demo credentials
- Permissive CORS policies
- No API key rotation
- Limited audit logging

## Database Design

### Design Principles
- One SQLite database per service
- No shared databases between services
- Service-specific schemas
- Optimistic locking for updates
- Soft deletes where appropriate

### Key Relationships

```
Consumer Service          Accounts Service
┌─────────────┐          ┌─────────────┐
│  customers  │          │  accounts   │
├─────────────┤          ├─────────────┤
│ id (PK)     │<---------│ consumerId  │
│ firstName   │          │ id (PK)     │
│ lastName    │          │ accountNum  │
│ ssn_encrypt │          │ type        │
└─────────────┘          └─────────────┘
                                │
                                ▼
                         ┌─────────────┐
                         │  snapshots  │
                         ├─────────────┤
                         │ accountId   │
                         │ id (PK)     │
                         │ balance     │
                         │ date        │
                         └─────────────┘
```

## Integration Patterns

### Service Communication
- **Synchronous**: REST over HTTP
- **Authentication**: JWT in Authorization header
- **Retry Logic**: Exponential backoff
- **Timeouts**: 30 second default
- **Circuit Breaker**: Not implemented (demo)

### Client Libraries
Each service provides a TypeScript client:
- Type-safe interfaces
- Automatic retry logic
- Token management
- Error handling

### Data Consistency
- **Eventual Consistency**: Services maintain local data
- **No Distributed Transactions**: Compensating transactions not implemented
- **Idempotency**: Not enforced (demo limitation)

## Deployment Architecture

### Docker Configuration
```yaml
services:
  security:
    image: fakebank/security:latest
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
      - JWT_SECRET=${JWT_SECRET}
    volumes:
      - ./data/security:/app/data
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3001/health"]
      interval: 30s
      timeout: 10s
      retries: 3
```

### Resource Limits
- Memory: 256MB per service
- CPU: 0.5 cores per service
- Storage: 1GB per database

### Scaling Considerations
⚠️ **Not designed for scaling**:
- SQLite databases (single writer)
- No horizontal scaling support
- No load balancing
- No service discovery
- Hardcoded service URLs

## Monitoring and Observability

### Health Checks
All services expose `/health` endpoints:
```json
{
  "status": "healthy",
  "service": "accounts",
  "uptime": 3600,
  "dependencies": {
    "database": "connected",
    "consumerService": "reachable"
  }
}
```

### Logging
- Winston JSON logging
- Log levels: error, warn, info, debug
- No centralized log aggregation
- Local file storage only

### Metrics
⚠️ **Limited metrics (demo only)**:
- Basic request counts
- Response times
- Error rates
- No distributed tracing
- No APM integration

### Data Lineage Tracking
- Request correlation IDs
- Service dependency mapping
- Data flow visualization
- Lineage JSON files in `data/` directories

## Known Limitations

This architecture is intentionally simplified for demonstration:

1. **No API Gateway**: Direct service access
2. **No Service Mesh**: Manual service discovery
3. **No Message Queue**: Synchronous communication only
4. **No Caching Layer**: In-memory caching only
5. **No CDN**: Static assets served directly
6. **No Load Balancer**: Single instance per service
7. **No Backup Strategy**: Data loss on container restart
8. **No Encryption at Rest**: Except for SSN fields
9. **No Rate Limiting**: Basic implementation only
10. **No Circuit Breakers**: Services fail immediately

## Future Considerations

If this were to be productionized (which it shouldn't be):

1. Replace SQLite with PostgreSQL
2. Implement proper API Gateway (Kong, AWS API Gateway)
3. Add message queue (RabbitMQ, Kafka)
4. Implement distributed caching (Redis)
5. Add service mesh (Istio, Linkerd)
6. Implement proper monitoring (Prometheus, Grafana)
7. Add distributed tracing (Jaeger, Zipkin)
8. Implement proper security (OAuth2, mTLS)
9. Add data encryption at rest
10. Implement backup and disaster recovery

---

Remember: This architecture is for demonstration and testing purposes only. It intentionally includes anti-patterns and simplifications that would be inappropriate for production use.