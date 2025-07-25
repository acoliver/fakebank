import { SecurityClient } from '@fakebank/security-client';

const testUsers = {
  information: { username: 'analyst1', password: 'Analyst123!' },
  customer_service: { username: 'cs_agent1', password: 'Agent123!' },
  branch_manager: { username: 'manager1', password: 'Manager123!' },
  supervisor: { username: 'admin', password: 'Admin123!' }
};

export async function getTestToken(role: 'information' | 'customer_service' | 'branch_manager' | 'supervisor'): Promise<string> {
  const client = new SecurityClient({
    baseUrl: process.env.SECURITY_SERVICE_URL || 'http://localhost:3001',
    timeout: 5000
  });
  
  const user = testUsers[role];
  const response = await client.login(user.username, user.password);
  return response.token;
}

// For unit tests, return mock tokens
export function getMockToken(role: 'information' | 'customer_service' | 'branch_manager' | 'supervisor'): string {
  const mockTokens = {
    information: 'test-info-token',
    customer_service: 'test-cs-token',
    branch_manager: 'test-manager-token',
    supervisor: 'test-admin-token'
  };
  return mockTokens[role];
}