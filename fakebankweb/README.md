# FakeBank Customer Service Portal

A modern, cyberpunk-themed customer service portal for FakeBank employees to manage customer accounts, process credit applications, and maintain system security.

⚠️ **IMPORTANT: This is a demonstration application for data lineage testing only. DO NOT use in production.**

⚠️ **KNOWN ISSUES: This UI has several bugs and incomplete features. It is a work in progress.**

![FakeBank Portal](public/og-image.png)

## Features

- 🔐 **Role-based Authentication** - Secure login with JWT tokens and role-based access control
- 👥 **Customer Management** - Search and view customer profiles, accounts, and transaction history
- 💳 **Credit Applications** - Create, review, and approve credit applications with real-time risk assessment
- 📊 **Risk Assessment Integration** - Automated risk scoring and recommendations
- 📝 **Audit Logging** - Complete audit trail for compliance and security
- 🌙 **Dark Theme** - Cyberpunk-inspired UI with neon accents
- 📱 **Responsive Design** - Works on desktop and mobile devices
- ♿ **Accessible** - WCAG 2.1 AA compliant

## User Roles

- **CUSTOMER_SERVICE** - Can search customers and create applications
- **BRANCH_MANAGER** - Can additionally approve/decline applications
- **SUPERVISOR** - Full access plus user management and audit logs
- **INFORMATION** - Read-only access to audit logs and reports

## Tech Stack

- **Frontend**: Next.js 14, React 18, TypeScript
- **Styling**: Tailwind CSS, shadcn/ui components
- **State Management**: Zustand
- **Forms**: React Hook Form + Zod validation
- **Tables**: TanStack Table
- **Charts**: Recharts
- **Testing**: Vitest, Playwright
- **Database**: SQLite (audit logs)
- **Deployment**: Docker

## Prerequisites

- Node.js 20+
- Docker 20.10+
- 2GB RAM minimum
- Backend services running (Security, Accounts, Consumer, Credit Rating, Risk Assessment)

## Quick Start

### Development

1. Clone the repository:
```bash
git clone https://github.com/fakebank/customer-portal.git
cd customer-portal
```

2. Install dependencies:
```bash
npm install
```

3. Copy environment variables:
```bash
cp .env.example .env.local
```

4. Update `.env.local` with your backend service URLs:
```env
SECURITY_SERVICE_URL=http://localhost:3001
ACCOUNTS_SERVICE_URL=http://localhost:3002
CONSUMER_SERVICE_URL=http://localhost:3000
CREDITRATING_SERVICE_URL=http://localhost:3003
RISK_ASSESSMENT_SERVICE_URL=http://localhost:3009
```

5. Run development server:
```bash
npm run dev
```

6. Open http://localhost:3000

### Docker Deployment

1. Build the image:
```bash
docker build -f docker/Dockerfile -t fakebankweb:latest .
```

2. Run with Docker Compose:
```bash
cd docker
docker-compose up -d
```

3. Access at http://localhost:3004

## Demo Credentials

| Username | Password | Role |
|----------|----------|------|
| cs_agent1 | Agent123! | CUSTOMER_SERVICE |
| cs_agent2 | Agent123! | CUSTOMER_SERVICE |
| manager1 | Manager123! | BRANCH_MANAGER |
| manager2 | Manager123! | BRANCH_MANAGER |
| admin | Admin123! | SUPERVISOR |
| analyst1 | Analyst123! | INFORMATION |

## Project Structure

```
src/
├── app/              # Next.js app router pages
├── components/       # React components
│   ├── ui/          # shadcn/ui components
│   └── navigation/  # Nav components
├── services/        # Business logic services
├── lib/            # Utilities and clients
├── hooks/          # Custom React hooks
├── stores/         # Zustand stores
├── types/          # TypeScript definitions
└── utils/          # Helper functions
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm test` - Run unit tests
- `npm run test:e2e` - Run E2E tests
- `npm run lint` - Lint code
- `npm run typecheck` - Check TypeScript

## API Documentation

See [docs/API.md](docs/API.md) for complete API documentation.

## Deployment Guide

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for production deployment instructions.

## Contributing

Please read [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines.

## Security

- All API endpoints require authentication (except health check)
- JWT tokens expire after 1 hour
- Passwords are never stored (handled by Security Service)
- All actions are logged for audit trail
- Role-based access control enforced at API and UI levels

## Performance

- Initial bundle size < 200KB
- Lighthouse scores: Performance > 90, Accessibility > 95
- Code splitting on all routes
- Lazy loading for heavy components
- Optimized images with next/image

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Android)

## Known Issues and Bugs

### UI/UX Issues
1. **Form Validation Problems**:
   - Credit application forms may not properly validate all fields
   - Error messages sometimes don't clear after correction
   - Date pickers may show incorrect formats

2. **Table and Data Display**:
   - Sorting doesn't work correctly on all columns
   - Pagination may reset when filtering
   - Some data doesn't refresh without page reload

3. **Mobile Responsiveness**:
   - Navigation menu doesn't collapse properly on mobile
   - Tables overflow on small screens
   - Forms are difficult to use on mobile devices

4. **Session Management**:
   - Session timeout doesn't always redirect to login
   - Token refresh sometimes fails silently
   - Logout may not clear all cached data

### Technical Issues
- The consumer service uses port 3000 which conflicts with Next.js default
- Use port 3004 for the portal when running locally
- Mock data is used when backend services are unavailable
- State management inconsistencies between components
- Memory leaks in some long-running sessions

### Features Under Development
- Dashboard charts are using mock data
- Export functionality is not fully implemented
- Search filters don't persist across navigation
- Audit log filtering is limited

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Support

For issues and feature requests, please use the GitHub issue tracker.

---

Built with ❤️ by the FakeBank Team