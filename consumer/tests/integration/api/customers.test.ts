import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { Application } from '../../../src/index';
import { setupTestDatabase, cleanupTestDatabase, clearDatabase } from '../../utils/testDb';
import { createCustomerFixture } from '../../fixtures/customers';
import { getMockToken } from '../../utils/authHelper';

describe('Customer API Endpoints', () => {
  let app: Express;
  let application: Application;
  let authToken: string;

  beforeAll(async () => {
    await setupTestDatabase();
    application = new Application();
    await application.initialize();
    app = application.getApp();
    
    // Get auth token for tests - using mock token for now
    // In real integration tests with security service running, use getTestToken('customer_service')
    authToken = getMockToken('customer_service');
  });

  afterAll(async () => {
    await application.stop();
    await cleanupTestDatabase();
  });

  beforeEach(async () => {
    await clearDatabase();
  });

  describe('POST /api/v1/customers', () => {
    it('should create a new customer', async () => {
      // REQ-001: RESTful JSON API with Express.js
      const customerData = createCustomerFixture();
      
      const response = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${authToken}`)
        .send(customerData)
        .expect(201);
      
      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toMatch(/^[A-Z]-\d{3}-\d{3}-\d{3}$/);
      expect(response.body.data.firstName).toBe(customerData.firstName);
      expect(response.body.data.ssn).toBe('XXX-XX-6789');
    });

    it('should require authentication', async () => {
      const customerData = createCustomerFixture();
      
      await request(app)
        .post('/api/v1/customers')
        .send(customerData)
        .expect(401);
    });

    it('should require write permission', async () => {
      // Get INFORMATION role token (read-only)
      const infoToken = getMockToken('information');
      
      await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${infoToken}`)
        .send(createCustomerFixture())
        .expect(403);
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ firstName: 'John' })
        .expect(400);
      
      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain('required');
    });

    it('should validate email format', async () => {
      const invalidCustomer = { ...createCustomerFixture(), email: 'invalid' };
      
      const response = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidCustomer)
        .expect(400);
      
      expect(response.body.error.field).toBe('email');
    });
  });

  describe('GET /api/v1/customers/:id', () => {
    it('should retrieve customer by ID', async () => {
      // Create a customer first
      const createResponse = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createCustomerFixture());
      
      const customerId = createResponse.body.data.id;
      
      const response = await request(app)
        .get(`/api/v1/customers/${customerId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(customerId);
    });

    it('should return 404 for non-existent customer', async () => {
      await request(app)
        .get('/api/v1/customers/Z-999-999-999')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });

    it('should allow any authenticated role for read', async () => {
      const infoToken = getMockToken('information');
      
      await request(app)
        .get('/api/v1/customers/A-123-456-789')
        .set('Authorization', `Bearer ${infoToken}`)
        .expect(404); // 404 because customer doesn't exist, not 403
    });
  });

  describe('GET /api/v1/customers', () => {
    it('should list customers with pagination', async () => {
      // Create multiple customers
      for (let i = 0; i < 5; i++) {
        await request(app)
          .post('/api/v1/customers')
          .set('Authorization', `Bearer ${authToken}`)
          .send(createCustomerFixture({ email: `customer${i}@example.com` }));
      }
      
      const response = await request(app)
        .get('/api/v1/customers?limit=2&offset=1')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(response.body.data.items).toHaveLength(2);
      expect(response.body.data.total).toBe(5);
      expect(response.body.data.limit).toBe(2);
      expect(response.body.data.offset).toBe(1);
    });

    it('should enforce maximum limit of 100', async () => {
      // REQ-008: Maximum 100 records per search query
      const response = await request(app)
        .get('/api/v1/customers?limit=200')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(response.body.data.limit).toBe(100);
    });

    it('should exclude soft-deleted customers', async () => {
      // REQ-005: Soft delete by default
      const createResponse = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createCustomerFixture());
      
      const customerId = createResponse.body.data.id;
      
      // Soft delete the customer
      await request(app)
        .delete(`/api/v1/customers/${customerId}`)
        .set('Authorization', `Bearer ${authToken}`);
      
      const listResponse = await request(app)
        .get('/api/v1/customers')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      const customerIds = listResponse.body.data.items.map((c: any) => c.id);
      expect(customerIds).not.toContain(customerId);
    });
  });

  describe('PUT /api/v1/customers/:id', () => {
    it('should update customer', async () => {
      const createResponse = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createCustomerFixture());
      
      const customerId = createResponse.body.data.id;
      
      const response = await request(app)
        .put(`/api/v1/customers/${customerId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ firstName: 'Jane' })
        .expect(200);
      
      expect(response.body.data.firstName).toBe('Jane');
      expect(response.body.data.lastName).toBe(createResponse.body.data.lastName);
    });

    it('should require write permission for update', async () => {
      const infoToken = getMockToken('information');
      
      await request(app)
        .put('/api/v1/customers/A-123-456-789')
        .set('Authorization', `Bearer ${infoToken}`)
        .send({ firstName: 'Jane' })
        .expect(403);
    });

    it('should require SUPERVISOR role to update SSN', async () => {
      // Create a customer first
      const createResponse = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createCustomerFixture());
      
      const customerId = createResponse.body.data.id;
      
      // Try to update SSN with CUSTOMER_SERVICE role
      const response = await request(app)
        .put(`/api/v1/customers/${customerId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ ssn: '987-65-4321' })
        .expect(400);
      
      expect(response.body.error.message).toContain('SUPERVISOR');
    });
  });

  describe('DELETE /api/v1/customers/:id', () => {
    it('should soft delete customer', async () => {
      // REQ-005: Soft delete by default
      const createResponse = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createCustomerFixture());
      
      const customerId = createResponse.body.data.id;
      
      await request(app)
        .delete(`/api/v1/customers/${customerId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(204);
      
      // Customer should not be in regular list
      const listResponse = await request(app)
        .get('/api/v1/customers')
        .set('Authorization', `Bearer ${authToken}`);
      
      const customerIds = listResponse.body.data.items.map((c: any) => c.id);
      expect(customerIds).not.toContain(customerId);
    });
  });

  describe('DELETE /api/v1/customers/:id/purge', () => {
    it('should permanently delete soft-deleted customer', async () => {
      // REQ-005: Optional purge functionality
      const createResponse = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createCustomerFixture());
      
      const customerId = createResponse.body.data.id;
      
      // First soft delete
      await request(app)
        .delete(`/api/v1/customers/${customerId}`)
        .set('Authorization', `Bearer ${authToken}`);
      
      // Then purge
      await request(app)
        .delete(`/api/v1/customers/${customerId}/purge`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(204);
    });

    it('should not purge active customer', async () => {
      const adminToken = getMockToken('supervisor');
      const createResponse = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createCustomerFixture());
      
      const customerId = createResponse.body.data.id;
      
      await request(app)
        .delete(`/api/v1/customers/${customerId}/purge`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(400);
    });

    it('should require SUPERVISOR role for purge', async () => {
      const createResponse = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createCustomerFixture());
      
      const customerId = createResponse.body.data.id;
      
      // First soft delete
      await request(app)
        .delete(`/api/v1/customers/${customerId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(204);
      
      // Try to purge with non-SUPERVISOR role
      await request(app)
        .delete(`/api/v1/customers/${customerId}/purge`)
        .set('Authorization', `Bearer ${authToken}`) // CUSTOMER_SERVICE role
        .expect(403);
    });
  });

  describe('POST /api/v1/customers/search', () => {
    it('should search by SSN', async () => {
      // REQ-006: SSN search via POST endpoint only
      const customer = createCustomerFixture({ ssn: '123-45-6789' });
      await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${authToken}`)
        .send(customer);
      
      const response = await request(app)
        .post('/api/v1/customers/search')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ ssn: '123-45-6789' })
        .expect(200);
      
      expect(response.body.data.items).toHaveLength(1);
      expect(response.body.data.items[0].email).toBe(customer.email);
    });

    it('should not allow SSN in query parameters', async () => {
      // REQ-006: SSN search via POST endpoint only (never in URL/query params)
      await request(app)
        .get('/api/v1/customers?ssn=123-45-6789')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);
    });

    it('should enforce maximum 100 results', async () => {
      // REQ-008: Maximum 100 records per search query
      const response = await request(app)
        .post('/api/v1/customers/search')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ lastName: 'Doe', limit: 200 })
        .expect(200);
      
      expect(response.body.data.limit).toBe(100);
    });

    it('should require search criteria', async () => {
      // REQ-008: Explicit error on broad queries
      await request(app)
        .post('/api/v1/customers/search')
        .set('Authorization', `Bearer ${authToken}`)
        .send({})
        .expect(400);
    });
  });
});