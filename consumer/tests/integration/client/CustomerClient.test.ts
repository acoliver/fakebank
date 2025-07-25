import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { CustomerClient } from '@client/CustomerClient';
import { Application } from '../../../src/index';
import { setupTestDatabase, cleanupTestDatabase, clearDatabase } from '../../utils/testDb';
import { createCustomerFixture } from '../../fixtures/customers';
import { getMockToken } from '../../utils/authHelper';
import { Config } from '../../../src/config';
import type { Express } from 'express';

describe('CustomerClient Integration', () => {
  let client: CustomerClient;
  let application: Application;
  let app: Express;
  let baseUrl: string;
  let apiKey: string;

  beforeAll(async () => {
    // Disable rate limiting for client integration tests
    process.env['RATE_LIMIT_MAX'] = '10000';
    process.env['RATE_LIMIT_WINDOW_MS'] = '1';
    Config.reset(); // Reset config to pick up new env vars
    
    await setupTestDatabase();
    application = new Application();
    await application.initialize();
    
    const server = await application.start();
    const address = server.address();
    const port = typeof address === 'object' ? address?.port : 3000;
    baseUrl = `http://localhost:${port}`;
    
    // Use test auth helper
    apiKey = getMockToken('customer_service');
    
    // Ensure baseUrl is set before creating client
    if (!baseUrl || baseUrl.includes('undefined')) {
      baseUrl = 'http://localhost:3000'; // fallback to default
    }
    
    client = new CustomerClient({
      baseUrl,
      apiKey,
      timeout: 5000
    });
  });

  afterAll(async () => {
    await application.stop();
    await cleanupTestDatabase();
  });

  beforeEach(async () => {
    await clearDatabase();
  });

  describe('createCustomer', () => {
    it('should create a new customer', async () => {
      // REQ-009: TypeScript client library for service integration
      const customerData = createCustomerFixture();
      
      const result = await client.createCustomer(customerData);
      
      expect(result.id).toMatch(/^[A-Z]-\d{3}-\d{3}-\d{3}$/);
      expect(result.firstName).toBe(customerData.firstName);
      expect(result.email).toBe(customerData.email);
      expect(result.ssn).toBe('XXX-XX-6789');
    });

    it('should handle validation errors', async () => {
      const invalidData = { ...createCustomerFixture(), email: 'invalid' };
      
      await expect(client.createCustomer(invalidData))
        .rejects.toThrow('Invalid email format');
    });

    it('should include auth header', async () => {
      const fetchSpy = vi.spyOn(global, 'fetch');
      
      await client.createCustomer(createCustomerFixture());
      
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': apiKey
          })
        })
      );
      
      fetchSpy.mockRestore();
    });
  });

  describe('getCustomer', () => {
    it('should retrieve customer by ID', async () => {
      const created = await client.createCustomer(createCustomerFixture());
      
      const result = await client.getCustomer(created.id);
      
      expect(result.id).toBe(created.id);
      expect(result.email).toBe(created.email);
    });

    it('should throw error for non-existent customer', async () => {
      await expect(client.getCustomer('Z-999-999-999'))
        .rejects.toThrow('Customer not found');
    });
  });

  describe('listCustomers', () => {
    it('should list customers with pagination', async () => {
      // Create multiple customers
      for (let i = 0; i < 5; i++) {
        await client.createCustomer(
          createCustomerFixture({ email: `customer${i}@example.com` })
        );
      }
      
      const result = await client.listCustomers(2, 1);
      
      expect(result.items).toHaveLength(2);
      expect(result.total).toBe(5);
      expect(result.limit).toBe(2);
      expect(result.offset).toBe(1);
    });

    it('should use default pagination', async () => {
      const result = await client.listCustomers();
      
      expect(result.limit).toBe(10);
      expect(result.offset).toBe(0);
    });
  });

  describe('updateCustomer', () => {
    it('should update customer data', async () => {
      const created = await client.createCustomer(createCustomerFixture());
      
      const updated = await client.updateCustomer(created.id, { firstName: 'Jane' });
      
      expect(updated.id).toBe(created.id);
      expect(updated.firstName).toBe('Jane');
      expect(updated.lastName).toBe(created.lastName);
    });

    it('should handle partial updates', async () => {
      const created = await client.createCustomer(createCustomerFixture());
      
      const updated = await client.updateCustomer(created.id, { 
        city: 'New York',
        state: 'NY'
      });
      
      expect(updated.city).toBe('New York');
      expect(updated.state).toBe('NY');
      expect(updated.firstName).toBe(created.firstName);
    });
  });

  describe('deleteCustomer', () => {
    it('should soft delete customer', async () => {
      const created = await client.createCustomer(createCustomerFixture());
      
      await client.deleteCustomer(created.id);
      
      // Customer should not appear in list
      const list = await client.listCustomers();
      const ids = list.items.map(c => c.id);
      expect(ids).not.toContain(created.id);
    });

    it('should handle non-existent customer', async () => {
      await expect(client.deleteCustomer('Z-999-999-999'))
        .rejects.toThrow('Customer not found');
    });
  });

  describe('purgeCustomer', () => {
    it('should permanently delete soft-deleted customer', async () => {
      const created = await client.createCustomer(createCustomerFixture());
      
      await client.deleteCustomer(created.id);
      await client.purgeCustomer(created.id);
      
      await expect(client.getCustomer(created.id))
        .rejects.toThrow('Customer not found');
    });

    it('should not purge active customer', async () => {
      const created = await client.createCustomer(createCustomerFixture());
      
      await expect(client.purgeCustomer(created.id))
        .rejects.toThrow('Cannot purge active customer');
    });
  });

  describe('searchCustomers', () => {
    it('should search by SSN', async () => {
      const customer = await client.createCustomer(
        createCustomerFixture({ ssn: '123-45-6789' })
      );
      
      const result = await client.searchCustomers({ ssn: '123-45-6789' });
      
      expect(result.items).toHaveLength(1);
      expect(result.items[0].id).toBe(customer.id);
    });

    it('should search by email', async () => {
      await client.createCustomer(
        createCustomerFixture({ email: 'john.doe@example.com' })
      );
      await client.createCustomer(
        createCustomerFixture({ email: 'jane.doe@example.com' })
      );
      
      const result = await client.searchCustomers({ email: 'jane.doe@example.com' });
      
      expect(result.items).toHaveLength(1);
      expect(result.items[0].email).toBe('jane.doe@example.com');
    });

    it('should enforce search criteria requirement', async () => {
      await expect(client.searchCustomers({}))
        .rejects.toThrow('Search criteria required');
    });
  });

  describe('healthCheck', () => {
    it('should check service health', async () => {
      const result = await client.healthCheck();
      
      expect(result).toBe(true);
    });

    it('should handle timeout', async () => {
      const timeoutClient = new CustomerClient({
        baseUrl,
        apiKey,
        timeout: 1 // 1ms timeout
      });
      
      await expect(timeoutClient.healthCheck())
        .rejects.toThrow('Request timeout');
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors', async () => {
      const offlineClient = new CustomerClient({
        baseUrl: 'http://localhost:99999',
        apiKey
      });
      
      await expect(offlineClient.healthCheck())
        .rejects.toThrow('Network error');
    });

    it('should handle unauthorized errors', async () => {
      const unauthorizedClient = new CustomerClient({
        baseUrl,
        apiKey: 'Bearer invalid-key'
      });
      
      await expect(unauthorizedClient.listCustomers())
        .rejects.toThrow('Unauthorized');
    });

    it('should handle rate limit errors', async () => {
      // Make many requests to trigger rate limit
      const promises = [];
      for (let i = 0; i < 101; i++) {
        promises.push(client.listCustomers());
      }
      
      await expect(Promise.all(promises))
        .rejects.toThrow('Too many requests');
    });

    it('should parse API error responses', async () => {
      const invalidData = { ...createCustomerFixture(), email: '' };
      
      try {
        await client.createCustomer(invalidData);
        expect.fail('Should have thrown error');
      } catch (error: any) {
        expect(error.message).toContain('required');
        expect(error.field).toBe('email');
      }
    });
  });

  describe('Request Configuration', () => {
    it('should respect timeout setting', async () => {
      const slowClient = new CustomerClient({
        baseUrl,
        apiKey,
        timeout: 100
      });
      
      // Mock a slow endpoint
      const fetchSpy = vi.spyOn(global, 'fetch').mockImplementation(
        () => new Promise(resolve => setTimeout(resolve, 200))
      );
      
      await expect(slowClient.listCustomers())
        .rejects.toThrow('Request timeout');
      
      fetchSpy.mockRestore();
    });

    it('should set proper content type', async () => {
      const fetchSpy = vi.spyOn(global, 'fetch');
      
      await client.createCustomer(createCustomerFixture());
      
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/json'
          })
        })
      );
      
      fetchSpy.mockRestore();
    });

    it('should stringify request body', async () => {
      const fetchSpy = vi.spyOn(global, 'fetch');
      const customerData = createCustomerFixture();
      
      await client.createCustomer(customerData);
      
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: JSON.stringify(customerData)
        })
      );
      
      fetchSpy.mockRestore();
    });
  });
});