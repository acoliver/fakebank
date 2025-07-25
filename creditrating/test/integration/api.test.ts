import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import { Application } from 'express';
import { DataSource } from 'typeorm';
import { SecurityClient } from '@fakebank/security-client';
import { createApp } from '@app';
import { Consumer } from '@models/Consumer';
import { Account } from '@models/Account';
import { PublicRecord } from '@models/PublicRecord';
import { Inquiry } from '@models/Inquiry';
import { Employment } from '@models/Employment';
import { AccountType, AccountStatus, InquiryType } from '@types';

describe('API Integration Tests', () => {
  let app: Application;
  let dataSource: DataSource;
  let mockSecurityClient: any;

  beforeEach(async () => {
    // Setup in-memory database
    dataSource = new DataSource({
      type: 'sqlite',
      database: ':memory:',
      synchronize: true,
      entities: [Consumer, Account, PublicRecord, Inquiry, Employment]
    });
    await dataSource.initialize();

    // Mock security client
    mockSecurityClient = {
      verifyToken: vi.fn()
    };

    // Create app with mocked dependencies
    app = createApp(dataSource, mockSecurityClient as SecurityClient);

    // Seed test data
    const consumerRepo = dataSource.getRepository(Consumer);
    const accountRepo = dataSource.getRepository(Account);
    
    const testConsumer = await consumerRepo.save({
      ssn: '123-45-6789',
      firstName: 'John',
      lastName: 'Doe',
      dateOfBirth: new Date('1980-01-01'),
      currentAddressStreet: '123 Main St',
      currentAddressCity: 'Anytown',
      currentAddressState: 'CA',
      currentAddressZipCode: '12345',
      creditScore: 700
    });

    await accountRepo.save({
      accountNumber: 'CC1234',
      type: AccountType.CREDIT_CARD,
      creditor: 'Test Bank',
      status: AccountStatus.OPEN,
      balance: 2500,
      creditLimit: 10000,
      monthlyPayment: 125,
      openDate: new Date('2020-01-01'),
      consumerSsn: testConsumer.ssn
    });
  });

  afterEach(async () => {
    await dataSource.destroy();
  });

  describe('Full API Flow', () => {
    it('should handle complete credit check workflow', async () => {
      // REQ-003, REQ-004, REQ-005, REQ-006: Complete workflow test
      
      // Setup auth
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user123',
          username: 'testuser',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      });

      // Step 1: Search for consumer
      const searchResponse = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Bearer valid-token')
        .send({ firstName: 'John', lastName: 'Doe' });

      expect(searchResponse.status).toBe(200);
      expect(searchResponse.body.results).toHaveLength(1);
      expect(searchResponse.body.results[0].fullName).toBe('John Doe');

      const ssn = '123-45-6789'; // In real app, would extract from search results

      // Step 2: Perform soft pull
      const softPullResponse = await request(app)
        .post('/api/v1/credit-report/soft')
        .set('Authorization', 'Bearer valid-token')
        .send({ ssn });

      expect(softPullResponse.status).toBe(200);
      expect(softPullResponse.body.creditScore).toBe(700);
      expect(softPullResponse.body.currentAccounts).toHaveLength(1);
      expect(softPullResponse.body.closedAccounts).toBeUndefined();
      expect(softPullResponse.body.inquiries).toBeUndefined();

      // Step 3: Perform hard pull
      const hardPullResponse = await request(app)
        .post('/api/v1/credit-report/hard')
        .set('Authorization', 'Bearer valid-token')
        .send({ ssn });

      expect(hardPullResponse.status).toBe(200);
      expect(hardPullResponse.body.creditScore).toBe(700);
      expect(hardPullResponse.body.currentAccounts).toHaveLength(1);
      expect(hardPullResponse.body.closedAccounts).toBeDefined();
      expect(hardPullResponse.body.inquiries).toBeDefined();
      expect(hardPullResponse.body.employment).toBeDefined();

      // Verify inquiry was recorded
      const inquiryRepo = dataSource.getRepository(Inquiry);
      const inquiries = await inquiryRepo.find({ where: { consumerSsn: ssn } });
      expect(inquiries).toHaveLength(1);
      expect(inquiries[0].creditor).toBe('FakeBank');
      expect(inquiries[0].type).toBe(InquiryType.HARD);
    });
  });

  describe('Search Endpoint', () => {
    it('should search by first name with authentication', async () => {
      // REQ-016, REQ-020: Search endpoint with auth
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user123',
          username: 'testuser',
          role: 'BRANCH_MANAGER',
          isActive: true
        }
      });

      const response = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Bearer valid-token')
        .send({ firstName: 'John' });

      expect(response.status).toBe(200);
      expect(response.body.results).toBeInstanceOf(Array);
    });

    it('should reject search without authentication', async () => {
      // REQ-020: All endpoints except health check require valid JWT authentication
      const response = await request(app)
        .post('/api/v1/search')
        .send({ firstName: 'John' });

      expect(response.status).toBe(401);
    });

    it('should reject search with invalid role', async () => {
      // REQ-002: Only specific roles allowed
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user123',
          username: 'testuser',
          role: 'INFORMATION',
          isActive: true
        }
      });

      const response = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Bearer valid-token')
        .send({ firstName: 'John' });

      expect(response.status).toBe(403);
    });
  });

  describe('Credit Report Endpoints', () => {
    it('should perform soft pull with valid authentication', async () => {
      // REQ-017: Soft pull endpoint
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user123',
          username: 'testuser',
          role: 'SUPERVISOR',
          isActive: true
        }
      });

      const response = await request(app)
        .post('/api/v1/credit-report/soft')
        .set('Authorization', 'Bearer valid-token')
        .send({ ssn: '123-45-6789' });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('consumer');
      expect(response.body).toHaveProperty('creditScore');
      expect(response.body).toHaveProperty('currentAccounts');
      expect(response.body).toHaveProperty('publicRecords');
    });

    it('should perform hard pull and record inquiry', async () => {
      // REQ-018: Hard pull endpoint
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user123',
          username: 'testuser',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      });

      const inquiryRepo = dataSource.getRepository(Inquiry);
      const inquiriesBefore = await inquiryRepo.count();

      const response = await request(app)
        .post('/api/v1/credit-report/hard')
        .set('Authorization', 'Bearer valid-token')
        .send({ ssn: '123-45-6789' });

      expect(response.status).toBe(200);
      
      const inquiriesAfter = await inquiryRepo.count();
      expect(inquiriesAfter).toBe(inquiriesBefore + 1);
    });

    it('should return 404 for non-existent SSN', async () => {
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user123',
          username: 'testuser',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      });

      const response = await request(app)
        .post('/api/v1/credit-report/soft')
        .set('Authorization', 'Bearer valid-token')
        .send({ ssn: '999-99-9999' });

      expect(response.status).toBe(404);
    });
  });

  describe('Health Check', () => {
    it('should return health status without authentication', async () => {
      // REQ-019: Health check endpoint (no auth required)
      const response = await request(app)
        .get('/api/v1/health');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('service');
      expect(response.body).toHaveProperty('database');
      expect(response.body).toHaveProperty('timestamp');
    });

    it('should report healthy when database is connected', async () => {
      const response = await request(app)
        .get('/api/v1/health');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('healthy');
      expect(response.body.database).toBe('connected');
    });
  });

  describe('Error Handling', () => {
    it('should handle validation errors with proper format', async () => {
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user123',
          username: 'testuser',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      });

      const response = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Bearer valid-token')
        .send({}); // Missing required fields

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toHaveProperty('message');
      expect(response.body.error).toHaveProperty('type');
      expect(response.body.error).toHaveProperty('timestamp');
    });

    it('should handle authentication errors', async () => {
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: false,
        user: null
      });

      const response = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Bearer invalid-token')
        .send({ firstName: 'John' });

      expect(response.status).toBe(401);
      expect(response.body.error.type).toBe('AuthenticationError');
    });

    it('should handle authorization errors', async () => {
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user123',
          username: 'testuser',
          role: 'UNAUTHORIZED_ROLE',
          isActive: true
        }
      });

      const response = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Bearer valid-token')
        .send({ firstName: 'John' });

      expect(response.status).toBe(403);
      expect(response.body.error.type).toBe('AuthorizationError');
    });

    it('should handle not found errors', async () => {
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user123',
          username: 'testuser',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      });

      const response = await request(app)
        .post('/api/v1/credit-report/soft')
        .set('Authorization', 'Bearer valid-token')
        .send({ ssn: '000-00-0000' });

      expect(response.status).toBe(404);
      expect(response.body.error.type).toBe('NotFoundError');
    });
  });

  describe('Request Validation', () => {
    it('should handle malformed JSON', async () => {
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user123',
          username: 'testuser',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      });

      const response = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Bearer valid-token')
        .set('Content-Type', 'application/json')
        .send('{ invalid json');

      expect(response.status).toBe(400);
    });

    it('should handle missing content type', async () => {
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user123',
          username: 'testuser',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      });

      const response = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Bearer valid-token')
        .send('firstName=John');

      expect(response.status).toBe(400);
    });
  });

  describe('CORS', () => {
    it('should include CORS headers', async () => {
      const response = await request(app)
        .options('/api/v1/health');

      expect(response.headers['access-control-allow-origin']).toBeDefined();
      expect(response.headers['access-control-allow-methods']).toBeDefined();
    });
  });
});