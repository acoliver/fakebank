export interface MockConsumer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  status: string;
}

export const mockConsumers: MockConsumer[] = [
  {
    id: 'C-123-456-789',
    firstName: 'John',
    lastName: 'Doe',
    email: 'john.doe@example.com',
    status: 'active',
  },
  {
    id: 'C-987-654-321',
    firstName: 'Jane',
    lastName: 'Smith',
    email: 'jane.smith@example.com',
    status: 'active',
  },
  {
    id: 'C-555-555-555',
    firstName: 'Bob',
    lastName: 'Johnson',
    email: 'bob.johnson@example.com',
    status: 'inactive',
  },
  {
    id: 'C-111-222-333',
    firstName: 'Alice',
    lastName: 'Williams',
    email: 'alice.williams@example.com',
    status: 'active',
  },
  {
    id: 'C-444-444-444',
    firstName: 'Charlie',
    lastName: 'Brown',
    email: 'charlie.brown@example.com',
    status: 'suspended',
  },
];

export function getConsumerById(id: string): MockConsumer | undefined {
  return mockConsumers.find(c => c.id === id);
}

export function searchConsumersByName(name: string): MockConsumer[] {
  const searchTerm = name.toLowerCase();
  return mockConsumers.filter(c => 
    c.firstName.toLowerCase().includes(searchTerm) ||
    c.lastName.toLowerCase().includes(searchTerm)
  );
}