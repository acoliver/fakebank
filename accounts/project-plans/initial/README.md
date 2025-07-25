# Accounts Microservice - Autonomous Implementation Plan

This directory contains the phased implementation plan for the FakeBank accounts microservice, designed for autonomous execution by Claude Code with `--dangerously-skip-permissions`.

## Overview

The plan implements a RESTful microservice for managing banking account data with the following key features:

- RESTful JSON API with Express.js
- SQLite database with TypeORM and JSON columns for flexible metadata
- Multiple account types (credit, checking, savings, IRA, 401k, mortgage)
- Monthly statement snapshots with 24-month history
- Integration with consumer and security services
- TypeScript client library
- Docker deployment with resource limits
- OpenAPI/Swagger documentation
- Comprehensive test coverage (>90%)

## Phases

### Phase 1: Project Setup and Structure
- Initialize TypeScript project with strict configuration
- Set up ESLint with complexity rules (>10 warn, >20 error)
- Create directory structure
- Configure Docker

### Phase 2: Stub Scaffolding
- Create all component stubs throwing NotYetImplemented
- Define TypeScript interfaces and types
- Set up Express application structure
- Configure Winston logger

### Phase 3: TDD Specification
- Write comprehensive test suites for all functionality
- Tests assert actual behavior (not stub errors)
- Cover all requirements with >90% coverage target
- Include unit, integration, and e2e tests

### Phase 4: Core Implementation
- Replace stubs with working implementations
- Implement account CRUD operations
- Add monthly snapshot functionality
- Basic service integrations

### Phase 5: Integration & Search Implementation
- Complete authentication middleware
- Implement advanced search capabilities
- Add role-based authorization
- Complete all API endpoints

### Phase 6: Client Library, Docker Setup, and Documentation
- Complete TypeScript client library
- Finalize Docker configuration with resource limits
- Create OpenAPI documentation with Swagger UI
- Package for deployment

### Phase 7: Seed Data Generator
- Create post-deployment script
- Generate realistic account distributions
- Align with consumer service data
- Support incremental runs

### Phase 8: Final Testing and Documentation
- Achieve >90% code coverage
- Complete all documentation
- Performance testing
- Release preparation

## Execution Instructions

To execute this plan autonomously:

```bash
claude-code --dangerously-skip-permissions
```

Then instruct Claude to:
1. Read the overview at `project-plans/initial/00-overview.md`
2. Execute each phase in order (01, 02, 03, 04, 05, 06, 07, 08)
3. Run the verification script after each phase (01a, 02a, etc.)
4. Continue to the next phase after successful verification

## Key Requirements

- Realistic account numbers (credit cards with Luhn validation, prefixed investment accounts)
- Monthly snapshots on 15th or next business day
- Integration with @fakebank/customer-client
- JWT authentication via @fakebank/security-client
- Role-based authorization (CUSTOMER_SERVICE, BRANCH_MANAGER, SUPERVISOR, INFORMATION)
- Fast fail if consumer service unavailable
- Docker limits: 256-512MB memory, 0.5-1.0 CPU

## Success Criteria

The project is complete when:
- All tests pass with >90% coverage
- Docker deployment works with resource limits
- Client library builds successfully
- API documentation is available at /api/docs
- No TypeScript or ESLint errors remain
- Seed data generator aligns with consumer service
- All documentation is complete