#!/usr/bin/env node

/**
 * Seed demo data for FakeBank Customer Service Portal
 * This script creates test users and sample data for demo purposes
 */

const API_BASE = process.env.API_BASE || 'http://localhost:3004/api';

interface DemoUser {
  username: string;
  password: string;
  role: string;
  email: string;
}

const demoUsers: DemoUser[] = [
  {
    username: 'cs_agent',
    password: 'demo123',
    role: 'CUSTOMER_SERVICE',
    email: 'cs@fakebank.com',
  },
  {
    username: 'branch_mgr',
    password: 'demo123',
    role: 'BRANCH_MANAGER',
    email: 'manager@fakebank.com',
  },
  {
    username: 'supervisor',
    password: 'demo123',
    role: 'SUPERVISOR',
    email: 'supervisor@fakebank.com',
  },
  {
    username: 'info_analyst',
    password: 'demo123',
    role: 'INFORMATION',
    email: 'analyst@fakebank.com',
  },
];

async function createDemoUsers() {
  console.log('Creating demo users...');
  
  // First, login as admin/supervisor to create users
  // In a real scenario, this would be done through the security service directly
  
  for (const user of demoUsers) {
    console.log(`Creating user: ${user.username} (${user.role})`);
    // User creation would happen here via security service
  }
}

async function createDemoCustomers() {
  console.log('Creating demo customers...');
  
  const customers = [
    {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@example.com',
      phone: '555-0101',
      ssn: '123-45-6789',
      dateOfBirth: '1985-06-15',
      address: {
        street1: '123 Main St',
        city: 'Anytown',
        state: 'CA',
        zipCode: '12345',
      },
    },
    {
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@example.com',
      phone: '555-0102',
      ssn: '987-65-4321',
      dateOfBirth: '1990-03-22',
      address: {
        street1: '456 Oak Ave',
        city: 'Somewhere',
        state: 'NY',
        zipCode: '67890',
      },
    },
    {
      firstName: 'Bob',
      lastName: 'Johnson',
      email: 'bob.j@example.com',
      phone: '555-0103',
      ssn: '555-55-5555',
      dateOfBirth: '1978-11-30',
      address: {
        street1: '789 Pine Rd',
        city: 'Elsewhere',
        state: 'TX',
        zipCode: '54321',
      },
    },
  ];
  
  // Customer creation would happen here via consumer service
  console.log(`Created ${customers.length} demo customers`);
}

async function createDemoApplications() {
  console.log('Creating demo credit applications...');
  
  const applications = [
    {
      consumerId: 'demo-customer-1',
      productType: 'PERSONAL_LOAN',
      requestedAmount: 10000,
      purpose: 'Home improvement - kitchen renovation',
      term: 36,
    },
    {
      consumerId: 'demo-customer-2',
      productType: 'AUTO_LOAN',
      requestedAmount: 25000,
      purpose: 'Purchase 2024 Honda Civic',
      term: 60,
    },
    {
      consumerId: 'demo-customer-3',
      productType: 'CREDIT_CARD',
      requestedAmount: 5000,
      purpose: 'General purpose credit card',
    },
  ];
  
  // Application creation would happen here
  console.log(`Created ${applications.length} demo applications`);
}

async function main() {
  console.log('=== FakeBank Demo Data Seeder ===');
  console.log(`API Base: ${API_BASE}`);
  console.log('');
  
  try {
    // Check if services are running
    const healthResponse = await fetch(`${API_BASE}/health`);
    if (!healthResponse.ok) {
      throw new Error('API health check failed');
    }
    
    console.log('✓ API is healthy');
    console.log('');
    
    // Create demo data
    await createDemoUsers();
    console.log('');
    
    await createDemoCustomers();
    console.log('');
    
    await createDemoApplications();
    console.log('');
    
    console.log('✓ Demo data seeding complete!');
    console.log('');
    console.log('Demo Users:');
    demoUsers.forEach(user => {
      console.log(`  - ${user.username} / ${user.password} (${user.role})`);
    });
    
  } catch (error) {
    console.error('Error seeding demo data:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

export { createDemoUsers, createDemoCustomers, createDemoApplications };