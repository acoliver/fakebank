import type { CreateCustomerDto, Customer } from '../../src/types';

export const createCustomerFixture = (overrides?: Partial<CreateCustomerDto>): CreateCustomerDto => ({
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe@example.com',
  phone: '555-123-4567',
  address: '123 Main St',
  city: 'Anytown',
  state: 'CA',
  zip: '12345',
  ssn: '123-45-6789',
  ...overrides
});

export const createManyCustomerFixtures = (count: number): CreateCustomerDto[] => {
  const customers: CreateCustomerDto[] = [];
  
  for (let i = 0; i < count; i++) {
    customers.push({
      firstName: `First${i}`,
      lastName: `Last${i}`,
      email: `customer${i}@example.com`,
      phone: `555-${String(i).padStart(3, '0')}-${String(i % 10000).padStart(4, '0')}`,
      address: `${i} Test St`,
      city: i % 2 === 0 ? 'Testville' : 'Sampletown',
      state: i % 3 === 0 ? 'CA' : i % 3 === 1 ? 'NY' : 'TX',
      zip: String(10000 + i).substring(0, 5),
      ssn: `${String(100 + (i % 900)).padStart(3, '0')}-${String(10 + (i % 90)).padStart(2, '0')}-${String(1000 + (i % 9000)).padStart(4, '0')}`,
    });
  }
  
  return customers;
};

export const customerFixture: Customer = {
  id: 'A-123-456-789',
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe@example.com',
  phone: '555-123-4567',
  address: '123 Main St',
  city: 'Anytown',
  state: 'CA',
  zip: '12345',
  ssn: 'XXX-XX-6789',
  createdAt: new Date('2024-01-01T00:00:00Z'),
  updatedAt: new Date('2024-01-01T00:00:00Z'),
  deletedAt: null
};

export const deletedCustomerFixture: Customer = {
  ...customerFixture,
  id: 'B-987-654-321',
  email: 'deleted@example.com',
  deletedAt: new Date('2024-01-15T00:00:00Z')
};