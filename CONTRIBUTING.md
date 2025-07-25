# Contributing to FakeBank

Thank you for your interest in contributing to FakeBank! This demonstration project welcomes contributions that improve its effectiveness for data lineage testing.

⚠️ **REMINDER: This is a demonstration project for testing purposes only. Contributions should maintain its demo nature and not attempt to make it production-ready.**

## Table of Contents

1. [Getting Started](#getting-started)
2. [How to Contribute](#how-to-contribute)
3. [Development Setup](#development-setup)
4. [Coding Guidelines](#coding-guidelines)
5. [Commit Guidelines](#commit-guidelines)
6. [Pull Request Process](#pull-request-process)
7. [Areas for Contribution](#areas-for-contribution)

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/your-username/fakebank.git`
3. Add upstream remote: `git remote add upstream https://github.com/fakebank/fakebank.git`
4. Create a feature branch: `git checkout -b feature/your-feature-name`

## How to Contribute

### Reporting Bugs

Before creating bug reports, please check existing issues. When creating a bug report, include:

- Clear and descriptive title
- Steps to reproduce the issue
- Expected behavior
- Actual behavior
- Service(s) affected
- Environment details (OS, Node version, etc.)
- Relevant logs or error messages

**Note**: UI bugs in the web portal are known issues. Focus on backend service bugs.

### Suggesting Enhancements

Enhancement suggestions are welcome! Please provide:

- Clear and descriptive title
- Detailed description of the proposed enhancement
- Why this enhancement would be useful for data lineage testing
- Possible implementation approach

### Code Contributions

1. **Small Changes**: Fix typos, improve documentation, fix obvious bugs
2. **Medium Changes**: Add tests, improve error handling, enhance logging
3. **Large Changes**: New features, architectural changes (discuss first in issues)

## Development Setup

### Prerequisites

- Node.js 20.x or higher
- npm 9.x or higher
- Git
- Docker (optional but recommended)
- VS Code or similar IDE with TypeScript support

### Initial Setup

```bash
# Clone your fork
git clone https://github.com/your-username/fakebank.git
cd fakebank

# Install dependencies for all services
for service in security consumer accounts creditrating riskassessment fakebankweb; do
  cd $service
  npm install
  cd ..
done

# Copy environment files
for service in security consumer accounts creditrating riskassessment fakebankweb; do
  cd $service
  cp .env.example .env
  cd ..
done
```

### Running Tests

```bash
# Test individual service
cd [service-name]
npm test
npm run lint
npm run typecheck

# Test all services
./scripts/test-all.sh
```

## Coding Guidelines

### TypeScript Standards

1. **Use strict TypeScript**:
   - Enable all strict flags
   - Avoid `any` type
   - Define interfaces for all data structures

2. **Naming Conventions**:
   - Interfaces: PascalCase with "I" prefix or descriptive name
   - Classes: PascalCase
   - Functions/Methods: camelCase
   - Constants: UPPER_SNAKE_CASE
   - Files: kebab-case

3. **File Structure**:
   ```
   src/
   ├── controllers/    # Request handlers
   ├── services/      # Business logic
   ├── models/        # Data models
   ├── types/         # TypeScript types
   ├── utils/         # Utilities
   └── index.ts       # Entry point
   ```

### Code Style

1. **Use ESLint and Prettier**:
   ```bash
   npm run lint
   npm run format
   ```

2. **Async/Await over Promises**:
   ```typescript
   // Good
   async function getData() {
     const result = await fetchData();
     return result;
   }
   
   // Avoid
   function getData() {
     return fetchData().then(result => result);
   }
   ```

3. **Error Handling**:
   ```typescript
   try {
     const result = await riskyOperation();
     return result;
   } catch (error) {
     logger.error('Operation failed', { error });
     throw new CustomError('Operation failed', error);
   }
   ```

### Testing Standards

1. **Test Structure**:
   ```typescript
   describe('ServiceName', () => {
     describe('methodName', () => {
       it('should do something specific', async () => {
         // Arrange
         const input = { /* test data */ };
         
         // Act
         const result = await service.method(input);
         
         // Assert
         expect(result).toEqual(expected);
       });
     });
   });
   ```

2. **Test Coverage**:
   - Aim for >80% coverage
   - Test edge cases
   - Test error conditions
   - Use meaningful test descriptions

3. **Mock External Dependencies**:
   ```typescript
   vi.mock('./external-service', () => ({
     fetchData: vi.fn().mockResolvedValue(mockData)
   }));
   ```

## Commit Guidelines

### Commit Message Format

Follow the conventional commits specification:

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- **feat**: New feature
- **fix**: Bug fix
- **docs**: Documentation changes
- **style**: Code style changes (formatting, etc.)
- **refactor**: Code refactoring
- **test**: Adding or updating tests
- **chore**: Maintenance tasks

### Examples

```
feat(accounts): add transaction history endpoint

- Add GET /accounts/:id/transactions endpoint
- Include pagination support
- Add filtering by date range

Closes #123
```

```
fix(security): correct JWT expiration handling

JWT tokens were not properly validated for expiration.
This fix ensures expired tokens are rejected.
```

### Commit Best Practices

1. Keep commits atomic and focused
2. Write clear, descriptive messages
3. Reference issues when applicable
4. Use present tense ("add" not "added")
5. Keep subject line under 50 characters

## Pull Request Process

### Before Submitting

1. **Update your fork**:
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```

2. **Run all tests**:
   ```bash
   npm test
   npm run lint
   npm run typecheck
   ```

3. **Update documentation** if needed

4. **Add tests** for new functionality

### PR Guidelines

1. **Title**: Clear and descriptive
2. **Description**: 
   - What changes were made
   - Why were they made
   - How to test the changes
   - Screenshots for UI changes

3. **Link Issues**: Reference related issues

4. **Keep it focused**: One feature/fix per PR

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Documentation update
- [ ] Performance improvement
- [ ] Refactoring

## Testing
- [ ] Unit tests pass
- [ ] Integration tests pass
- [ ] Manual testing completed

## Checklist
- [ ] Code follows project style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] Tests added/updated
- [ ] No new warnings

## Related Issues
Closes #XXX
```

### Review Process

1. Automated checks must pass
2. At least one maintainer review required
3. Address review feedback
4. Squash commits if requested
5. Maintain civil and constructive discussion

## Areas for Contribution

### High Priority

1. **Bug Fixes**:
   - Fix known UI issues in web portal
   - Improve error handling
   - Fix race conditions

2. **Test Coverage**:
   - Add missing unit tests
   - Improve integration tests
   - Add E2E test scenarios

3. **Documentation**:
   - Improve API documentation
   - Add more code examples
   - Fix typos and clarity issues

### Medium Priority

1. **Performance**:
   - Optimize database queries
   - Improve service startup time
   - Reduce memory usage

2. **Developer Experience**:
   - Improve error messages
   - Better logging
   - Development scripts

3. **Data Generation**:
   - More realistic test data
   - Additional seed scripts
   - Data relationship improvements

### Low Priority

1. **UI Enhancements**:
   - Fix responsive design issues
   - Improve form validation
   - Better error displays

2. **Tooling**:
   - Additional development scripts
   - Docker improvements
   - CI/CD enhancements

### What NOT to Contribute

Please avoid:

1. **Production-Ready Features**:
   - Advanced security implementations
   - Production database support
   - High-availability features

2. **Major Architecture Changes**:
   - Microservice communication patterns
   - Database technology changes
   - Authentication system overhauls

3. **External Dependencies**:
   - Third-party service integrations
   - Cloud provider specific features
   - Proprietary libraries

## Questions?

If you have questions:

1. Check existing documentation
2. Search closed issues
3. Ask in an issue before starting major work
4. Be patient and respectful

## Code of Conduct

- Be respectful and inclusive
- Welcome newcomers
- Focus on constructive criticism
- Assume good intentions
- No harassment or discrimination

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing to FakeBank! Your efforts help make this a better demonstration and testing tool for the community.