# Contributing to FakeBank Accounts Microservice

Thank you for your interest in contributing to the FakeBank Accounts Microservice! This document provides guidelines and instructions for contributing to the project.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Development Workflow](#development-workflow)
- [Code Style Guidelines](#code-style-guidelines)
- [Testing Guidelines](#testing-guidelines)
- [Pull Request Process](#pull-request-process)
- [Commit Message Guidelines](#commit-message-guidelines)
- [Documentation](#documentation)
- [Reporting Issues](#reporting-issues)
- [Security](#security)

## Code of Conduct

By participating in this project, you agree to abide by our Code of Conduct:

- Be respectful and inclusive
- Welcome newcomers and help them get started
- Focus on constructive criticism
- Respect differing viewpoints and experiences
- Show empathy towards other community members

## Getting Started

1. Fork the repository on GitHub
2. Clone your fork locally
3. Set up the development environment
4. Create a feature branch
5. Make your changes
6. Submit a pull request

## Development Setup

### Prerequisites

- Node.js 20.x or higher
- npm 9.x or higher
- Git
- Visual Studio Code (recommended)
- Docker (optional, for integration testing)

### Initial Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/accounts.git
   cd accounts
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   ```bash
   cp .env.example .env
   # Edit .env with your local configuration
   ```

4. **Set up pre-commit hooks**:
   ```bash
   npm run prepare
   ```

5. **Build the project**:
   ```bash
   npm run build
   ```

6. **Run tests to verify setup**:
   ```bash
   npm test
   ```

### IDE Setup (VS Code)

1. Install recommended extensions:
   - ESLint
   - Prettier
   - TypeScript and JavaScript Language Features
   - Jest Runner
   - GitLens

2. Use workspace settings:
   ```json
   {
     "editor.formatOnSave": true,
     "editor.codeActionsOnSave": {
       "source.fixAll.eslint": true
     },
     "typescript.tsdk": "node_modules/typescript/lib"
   }
   ```

## Development Workflow

### 1. Create a Feature Branch

```bash
# Update main branch
git checkout main
git pull upstream main

# Create feature branch
git checkout -b feature/your-feature-name
```

Branch naming conventions:
- `feature/` - New features
- `fix/` - Bug fixes
- `docs/` - Documentation changes
- `refactor/` - Code refactoring
- `test/` - Test additions or fixes
- `chore/` - Maintenance tasks

### 2. Make Your Changes

Follow these guidelines:
- Write clean, readable code
- Follow existing patterns and conventions
- Add tests for new functionality
- Update documentation as needed
- Keep changes focused and atomic

### 3. Run Quality Checks

Before committing:

```bash
# Type checking
npm run typecheck

# Linting
npm run lint

# Formatting
npm run format

# Run tests
npm test

# Check test coverage
npm run test:coverage
```

### 4. Commit Your Changes

Follow our commit message guidelines (see below).

### 5. Push and Create Pull Request

```bash
git push origin feature/your-feature-name
```

Then create a pull request on GitHub.

## Code Style Guidelines

### TypeScript Standards

We follow strict TypeScript standards. See [TYPESCRIPT_STANDARDS.md](./docs/TYPESCRIPT_STANDARDS.md) for detailed guidelines.

Key points:
- Use explicit type annotations
- Avoid `any` type
- Prefer interfaces over type aliases for objects
- Use enums for fixed sets of values
- Enable strict mode

### General Guidelines

1. **File Organization**:
   ```typescript
   // 1. Imports (grouped and ordered)
   import { external } from 'external-package';
   import { internal } from '@/internal';
   import { relative } from './relative';

   // 2. Constants
   const CONSTANT_VALUE = 'value';

   // 3. Types/Interfaces
   interface MyInterface {
     property: string;
   }

   // 4. Main code
   export class MyClass {
     // Implementation
   }

   // 5. Exports
   export { MyClass };
   ```

2. **Naming Conventions**:
   - Classes: PascalCase (`AccountService`)
   - Interfaces: PascalCase with 'I' prefix optional (`IAccount` or `Account`)
   - Functions/Methods: camelCase (`getAccount`)
   - Constants: UPPER_SNAKE_CASE (`MAX_RETRY_COUNT`)
   - Files: kebab-case (`account-service.ts`)

3. **Function Guidelines**:
   - Keep functions small and focused
   - Use descriptive names
   - Document complex logic
   - Prefer pure functions
   - Handle errors explicitly

4. **Error Handling**:
   ```typescript
   // Good
   try {
     const result = await riskyOperation();
     return result;
   } catch (error) {
     logger.error('Operation failed', { error, context });
     throw new ServiceError('Operation failed', error);
   }

   // Bad
   try {
     return await riskyOperation();
   } catch (e) {
     console.log(e);
     throw e;
   }
   ```

5. **Async/Await**:
   - Always use async/await over callbacks
   - Handle promise rejections
   - Use Promise.all for parallel operations

### Code Quality Metrics

Maintain these metrics:
- Code coverage: >80%
- Cyclomatic complexity: <10 per function
- File length: <300 lines
- Function length: <50 lines
- ESLint warnings: 0

## Testing Guidelines

### Test Structure

```
test/
├── unit/              # Unit tests
├── integration/       # Integration tests
├── fixtures/          # Test data
└── utils/            # Test utilities
```

### Writing Tests

1. **Test File Naming**:
   - Unit tests: `*.test.ts`
   - Integration tests: `*.integration.test.ts`

2. **Test Structure**:
   ```typescript
   describe('AccountService', () => {
     let service: AccountService;
     let mockRepository: jest.Mocked<AccountRepository>;

     beforeEach(() => {
       // Setup
     });

     afterEach(() => {
       // Cleanup
     });

     describe('createAccount', () => {
       it('should create account with valid data', async () => {
         // Arrange
         const input = { ... };
         
         // Act
         const result = await service.createAccount(input);
         
         // Assert
         expect(result).toMatchObject({ ... });
       });

       it('should throw error for invalid data', async () => {
         // Test error cases
       });
     });
   });
   ```

3. **Test Guidelines**:
   - Write descriptive test names
   - Follow AAA pattern (Arrange, Act, Assert)
   - Test one thing per test
   - Mock external dependencies
   - Use fixtures for test data
   - Test edge cases and error scenarios

4. **Coverage Requirements**:
   - Statements: >80%
   - Branches: >75%
   - Functions: >80%
   - Lines: >80%

### Running Tests

```bash
# Run all tests
npm test

# Run unit tests only
npm run test:unit

# Run integration tests
npm run test:integration

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage

# Debug tests
npm run test:debug
```

## Pull Request Process

### Before Submitting

1. **Ensure all tests pass**:
   ```bash
   npm test
   ```

2. **Check code quality**:
   ```bash
   npm run lint
   npm run typecheck
   ```

3. **Update documentation**:
   - API documentation for new endpoints
   - README for new features
   - JSDoc comments for public APIs

4. **Self-review**:
   - Check for console.logs
   - Verify no sensitive data
   - Review for performance issues
   - Ensure backward compatibility

### PR Guidelines

1. **Title Format**:
   ```
   type(scope): Brief description
   
   Examples:
   feat(accounts): Add account freeze functionality
   fix(auth): Resolve token validation issue
   docs(api): Update endpoint documentation
   ```

2. **Description Template**:
   ```markdown
   ## Description
   Brief description of changes

   ## Type of Change
   - [ ] Bug fix
   - [ ] New feature
   - [ ] Breaking change
   - [ ] Documentation update

   ## Testing
   - [ ] Unit tests pass
   - [ ] Integration tests pass
   - [ ] Manual testing completed

   ## Checklist
   - [ ] Code follows style guidelines
   - [ ] Self-review completed
   - [ ] Documentation updated
   - [ ] No new warnings
   ```

3. **Review Process**:
   - At least 1 approval required
   - All CI checks must pass
   - No merge conflicts
   - Updated with latest main

## Commit Message Guidelines

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification.

### Format

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc)
- `refactor`: Code refactoring
- `perf`: Performance improvements
- `test`: Test additions or fixes
- `chore`: Maintenance tasks
- `ci`: CI/CD changes

### Examples

```bash
# Feature
feat(accounts): Add account archival functionality

Implement soft delete with archival support for compliance requirements.
Archived accounts are retained for 7 years.

Closes #123

# Bug fix
fix(validation): Correct account number validation for credit cards

The Luhn algorithm implementation was incorrectly handling 15-digit
Amex card numbers. This fix ensures all card types validate correctly.

# Breaking change
feat(api)!: Change account status enum values

BREAKING CHANGE: Account status values changed from
active/inactive/closed to active/suspended/closed for clarity.

Migration guide in CHANGELOG.md
```

## Documentation

### Code Documentation

1. **JSDoc Comments**:
   ```typescript
   /**
    * Creates a new account for the specified consumer.
    * 
    * @param consumerId - The consumer's unique identifier
    * @param accountData - Account creation parameters
    * @returns The created account object
    * @throws {ValidationError} If input data is invalid
    * @throws {ConflictError} If account already exists
    * 
    * @example
    * const account = await createAccount('C-123-456-789', {
    *   accountType: 'checking',
    *   metadata: { overdraftProtection: true }
    * });
    */
   ```

2. **README Updates**:
   - Update feature list
   - Add usage examples
   - Update configuration options

3. **API Documentation**:
   - Update OpenAPI spec
   - Add request/response examples
   - Document error scenarios

### When to Update Docs

- Adding new features
- Changing API contracts
- Modifying configuration
- Updating dependencies
- Changing deployment process

## Reporting Issues

### Bug Reports

Include:
1. Description of the issue
2. Steps to reproduce
3. Expected behavior
4. Actual behavior
5. Environment details
6. Error messages/logs
7. Screenshots (if applicable)

### Feature Requests

Include:
1. Use case description
2. Proposed solution
3. Alternative solutions
4. Additional context

### Issue Templates

Use the provided GitHub issue templates for consistency.

## Security

### Reporting Security Issues

**DO NOT** report security vulnerabilities through public GitHub issues.

Email: security@fakebank.com

Include:
- Description of vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if any)

### Security Guidelines

1. Never commit:
   - Passwords or secrets
   - API keys
   - Private keys
   - Customer data

2. Always:
   - Validate input data
   - Sanitize output
   - Use parameterized queries
   - Handle errors safely
   - Log security events

3. Dependencies:
   - Keep dependencies updated
   - Run security audits
   - Review dependency licenses

## Getting Help

- **Documentation**: Check existing docs first
- **Issues**: Search existing issues
- **Discussions**: Use GitHub Discussions
- **Chat**: Join our Slack channel
- **Email**: dev-support@fakebank.com

## Recognition

Contributors are recognized in:
- CONTRIBUTORS.md file
- Release notes
- Project documentation

Thank you for contributing to FakeBank! 🎉