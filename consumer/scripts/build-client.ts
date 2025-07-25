#!/usr/bin/env node
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

console.log('Building FakeBank Customer Client...');

try {
  // Clean dist/client directory
  const clientDistPath = path.join(process.cwd(), 'dist/client');
  if (fs.existsSync(clientDistPath)) {
    fs.rmSync(clientDistPath, { recursive: true });
  }

  // Build client library
  execSync('npm run build:client', { stdio: 'inherit' });

  // Create package.json for client
  const packageJson = {
    name: '@fakebank/customer-client',
    version: '1.0.0',
    description: 'TypeScript client for FakeBank Customer Service',
    main: 'index.js',
    types: 'index.d.ts',
    author: '',
    license: 'MIT',
    peerDependencies: {
      'node-fetch': '^3.0.0'
    }
  };

  fs.writeFileSync(
    path.join(clientDistPath, 'package.json'),
    JSON.stringify(packageJson, null, 2)
  );

  // Copy README
  const clientReadme = `# FakeBank Customer Client

TypeScript client library for FakeBank Customer Service API.

## Installation

\`\`\`bash
npm install @fakebank/customer-client
\`\`\`

## Usage

\`\`\`typescript
import { CustomerClient } from '@fakebank/customer-client';

const client = new CustomerClient({
  baseUrl: 'http://localhost:3000',
  apiKey: 'Bearer your-api-key'
});

// Get customer
const customer = await client.getCustomer('A-123-456-789');

// List customers
const customers = await client.listCustomers(10, 0);

// Search customers
const results = await client.searchCustomers({ email: 'john@example.com' });
\`\`\`

See main project README for full API documentation.
`;

  fs.writeFileSync(
    path.join(clientDistPath, 'README.md'),
    clientReadme
  );

  console.log('✅ Client library built successfully at dist/client/');
} catch (error) {
  console.error('❌ Build failed:', error);
  process.exit(1);
}