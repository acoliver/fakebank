# Contributing to FakeBank Customer Portal

Thank you for your interest in contributing to the FakeBank Customer Portal! This document provides guidelines and instructions for contributing.

## Code of Conduct

By participating in this project, you agree to abide by our code of conduct:
- Be respectful and inclusive
- Welcome newcomers and help them get started
- Focus on constructive criticism
- Respect differing viewpoints and experiences

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/YOUR_USERNAME/customer-portal.git`
3. Add upstream remote: `git remote add upstream https://github.com/fakebank/customer-portal.git`
4. Create a feature branch: `git checkout -b feature/your-feature-name`

## Development Setup

1. Install dependencies:
```bash
npm install
```

2. Copy environment variables:
```bash
cp .env.example .env.local
```

3. Run development server:
```bash
npm run dev
```

## Development Guidelines

### Code Style

- We use TypeScript - no `any` types without good reason
- Follow the existing code style (enforced by ESLint and Prettier)
- Use meaningful variable and function names
- Add comments for complex logic
- Keep functions small and focused

### Component Guidelines

- Use functional components with hooks
- Follow the component structure:
  ```tsx
  import statements
  
  interface Props {
    // Props definition
  }
  
  export function ComponentName({ prop1, prop2 }: Props) {
    // Hooks
    // Event handlers
    // Render
  }
  ```
- Place components in appropriate directories
- Create Storybook stories for new components

### State Management

- Use Zustand for global state
- Use React state for local component state
- Use React Query/SWR patterns for server state (via custom hooks)

### Testing

- Write unit tests for utilities and services
- Write integration tests for API routes
- Write E2E tests for critical user flows
- Aim for >80% code coverage

### Commit Messages

Follow conventional commits:
- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation changes
- `style:` Code style changes (formatting, etc)
- `refactor:` Code refactoring
- `test:` Adding tests
- `chore:` Maintenance tasks

Examples:
```
feat: add customer search by account number
fix: resolve login redirect issue
docs: update API documentation
```

## Pull Request Process

1. Update your fork:
```bash
git fetch upstream
git checkout main
git merge upstream/main
```

2. Create your feature branch:
```bash
git checkout -b feature/your-feature
```

3. Make your changes and commit:
```bash
git add .
git commit -m "feat: your feature description"
```

4. Run tests and linting:
```bash
npm test
npm run lint
npm run typecheck
```

5. Push to your fork:
```bash
git push origin feature/your-feature
```

6. Create a Pull Request:
- Go to the original repository
- Click "New Pull Request"
- Select your fork and branch
- Fill in the PR template
- Submit for review

### PR Requirements

- [ ] All tests pass
- [ ] No linting errors
- [ ] No TypeScript errors
- [ ] Documentation updated (if needed)
- [ ] Storybook story added (for new components)
- [ ] Screenshots included (for UI changes)

## Project Structure

```
src/
├── app/              # Next.js pages
├── components/       # Reusable components
├── services/         # Business logic
├── lib/              # Utilities
├── hooks/            # Custom hooks
├── stores/           # Zustand stores
├── types/            # TypeScript types
└── utils/            # Helper functions
```

## Testing

### Unit Tests
```bash
npm test
```

### E2E Tests
```bash
npm run test:e2e
```

### Test Coverage
```bash
npm run test:coverage
```

## Documentation

- Update README.md for significant features
- Update API.md for new endpoints
- Add JSDoc comments for public functions
- Create Storybook stories for components

## Release Process

1. Create release branch: `release/v1.2.3`
2. Update version in package.json
3. Update CHANGELOG.md
4. Create PR to main
5. After merge, tag the release
6. Deploy to production

## Need Help?

- Check existing issues and PRs
- Read the documentation
- Ask in discussions
- Contact maintainers

## Recognition

Contributors will be recognized in:
- README.md contributors section
- Release notes
- Project documentation

Thank you for contributing! 🎉