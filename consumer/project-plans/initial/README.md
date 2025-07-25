# Customer Microservice - Autonomous Implementation Plan

This directory contains the phased implementation plan for the FakeBank customer microservice, designed for autonomous execution by Claude Code with `--dangerously-skip-permissions`.

## Overview

The plan implements a lightweight RESTful microservice for managing banking customer data with the following key features:

- RESTful JSON API with Express.js
- SQLite database with TypeORM
- TypeScript client library
- Docker deployment with resource limits
- OpenAPI/Swagger documentation
- Comprehensive test coverage

## Phases

### Phase 1: Project Setup and Structure
- Initialize TypeScript project with strict configuration
- Set up ESLint with complexity rules and no-any enforcement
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
- Replace all stubs with working implementations
- Implement CRUD operations with soft delete
- Add authentication and rate limiting
- Generate seed data on startup

### Phase 5: Client Library, Docker Setup, and Documentation
- Complete TypeScript client library
- Finalize Docker configuration with resource limits
- Create OpenAPI documentation with Swagger UI
- Package for deployment

## Execution Instructions

To execute this plan autonomously:

```bash
claude-code --dangerously-skip-permissions
```

Then instruct Claude to:
1. Read the overview at `project-plans/initial/00-overview.md`
2. Execute each phase in order (01, 02, 03, 04, 05)
3. Run the verification script after each phase (01a, 02a, etc.)
4. Stop and report any verification failures

## Key Requirements

- Customer ID format: A-999-999-999
- Soft delete by default with purge option
- SSN search via POST only
- Bearer token auth with viewer/editor roles
- Max 100 records per search
- Rate limiting: 100 requests/minute
- Docker limits: 256-512MB memory, 0.5-1.0 CPU

## Success Criteria

The project is complete when:
- All tests pass with >90% coverage
- Docker deployment works with resource limits
- Client library builds successfully
- API documentation is available at /api/docs
- No TypeScript or ESLint errors remain