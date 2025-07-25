import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { Application } from 'express';
import { createApp } from '@app';
import { createTestDatabase, closeTestDatabase, clearTestDatabase, getTestDataSource } from '../../utils/testDatabase';
import { server } from '../../utils/mockServices';
import { createAuthHeader, createInvalidAuthHeader, expectValidationError, expectUnauthorizedError, expectForbiddenError } from '../../utils/testHelpers';
import { mockAccounts, createMockAccount } from '../../fixtures/accounts';
import { generateMonthlySnapshots } from '../../fixtures/snapshots';
import { Account } from '@models/Account';
import { AccountSnapshot } from '@models/AccountSnapshot';

describe('Account Routes Integration', () => {
  let app: Application;
  let accountRepository: any;
  let snapshotRepository: any;

  beforeAll(async () => {
    server.listen({ onUnhandledRequest: 'bypass' });
    await createTestDatabase();
    app = createApp();
    const dataSource = getTestDataSource();
    accountRepository = dataSource.getRepository(Account);
    snapshotRepository = dataSource.getRepository(AccountSnapshot);
  });

  afterAll(async () => {
    server.close();
    await closeTestDatabase();
  });

  beforeEach(async () => {
    await clearTestDatabase();
  });

  afterEach(() => {
    server.resetHandlers();
  });

  describe('POST /api/v1/accounts', () => {
    it('should create account with valid data - REQ-001', async () => {
      const accountData = {
        consumerId: 'C-123-456-789',
        accountType: 'checking',
        metadata: {
          accountSubtype: 'checking',
          overdraftProtection: true,
          minimumBalance: 100,
          monthlyFee: 10,
        },
      };

      const response = await request(app)
        .post('/api/v1/accounts')
        .set(createAuthHeader('BRANCH_MANAGER'))
        .send(accountData);

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        consumerId: accountData.consumerId,
        accountType: accountData.accountType,
        status: 'active',
        metadata: accountData.metadata,
      });
      expect(response.body.accountNumber).toMatch(/^\d{10}$/);
    });

    it('should require BRANCH_MANAGER or SUPERVISOR role - REQ-009', async () => {
      const accountData = {
        consumerId: 'C-123-456-789',
        accountType: 'checking',
        metadata: {},
      };

      const response = await request(app)
        .post('/api/v1/accounts')
        .set(createAuthHeader('CUSTOMER_SERVICE'))
        .send(accountData);

      expectForbiddenError(response);
    });

    it('should validate request body', async () => {
      const invalidData = {
        consumerId: 'invalid-format',
        accountType: 'invalid-type',
      };

      const response = await request(app)
        .post('/api/v1/accounts')
        .set(createAuthHeader('BRANCH_MANAGER'))
        .send(invalidData);

      expectValidationError(response);
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .post('/api/v1/accounts')
        .send({});

      expectUnauthorizedError(response);
    });
  });

  describe('GET /api/v1/accounts/:id', () => {
    it('should retrieve account by ID', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      const response = await request(app)
        .get(`/api/v1/accounts/${account.id}`)
        .set(createAuthHeader());

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(account.id);
      expect(response.body.accountNumber).toBe(account.accountNumber);
    });

    it('should return 404 for non-existent account', async () => {
      const response = await request(app)
        .get('/api/v1/accounts/non-existent-id')
        .set(createAuthHeader());

      expect(response.status).toBe(404);
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .get('/api/v1/accounts/some-id');

      expectUnauthorizedError(response);
    });
  });

  describe('PUT /api/v1/accounts/:id', () => {
    it('should update account status - REQ-001', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      const updateData = { status: 'suspended' };

      const response = await request(app)
        .put(`/api/v1/accounts/${account.id}`)
        .set(createAuthHeader('BRANCH_MANAGER'))
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('suspended');
    });

    it('should require BRANCH_MANAGER or SUPERVISOR role - REQ-009', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      const response = await request(app)
        .put(`/api/v1/accounts/${account.id}`)
        .set(createAuthHeader('CUSTOMER_SERVICE'))
        .send({ status: 'suspended' });

      expectForbiddenError(response);
    });

    it('should validate update data', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      const response = await request(app)
        .put(`/api/v1/accounts/${account.id}`)
        .set(createAuthHeader('BRANCH_MANAGER'))
        .send({ status: 'invalid-status' });

      expectValidationError(response);
    });
  });

  describe('DELETE /api/v1/accounts/:id', () => {
    it('should soft delete account - REQ-001', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      const response = await request(app)
        .delete(`/api/v1/accounts/${account.id}`)
        .set(createAuthHeader('SUPERVISOR'));

      expect(response.status).toBe(204);

      const deleted = await accountRepository.findOne({ where: { id: account.id } });
      expect(deleted.status).toBe('closed');
      expect(deleted.closedDate).toBeDefined();
    });

    it('should require SUPERVISOR role only - REQ-009', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      const response = await request(app)
        .delete(`/api/v1/accounts/${account.id}`)
        .set(createAuthHeader('BRANCH_MANAGER'));

      expectForbiddenError(response);
    });
  });

  describe('GET /api/v1/accounts/by-number/:number', () => {
    it('should retrieve account by account number with consumer info - REQ-010', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      const response = await request(app)
        .get(`/api/v1/accounts/by-number/${account.accountNumber}`)
        .set(createAuthHeader());

      expect(response.status).toBe(200);
      expect(response.body.accountNumber).toBe(account.accountNumber);
      expect(response.body.consumer).toBeDefined();
      expect(response.body.consumer.id).toBe(account.consumerId);
    });

    it('should return 404 for non-existent account number', async () => {
      const response = await request(app)
        .get('/api/v1/accounts/by-number/9999999999')
        .set(createAuthHeader());

      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/v1/accounts/consumer/:consumerId', () => {
    it('should retrieve all accounts for a consumer - REQ-010', async () => {
      const consumerId = 'C-123-456-789';
      const accounts = mockAccounts.filter(a => a.consumerId === consumerId);
      
      for (const account of accounts) {
        await accountRepository.save(account);
      }

      const response = await request(app)
        .get(`/api/v1/accounts/consumer/${consumerId}`)
        .set(createAuthHeader());

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(accounts.length);
      expect(response.body.every((a: any) => a.consumerId === consumerId)).toBe(true);
    });

    it('should return empty array for consumer with no accounts', async () => {
      const response = await request(app)
        .get('/api/v1/accounts/consumer/C-000-000-000')
        .set(createAuthHeader());

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });
  });

  describe('POST /api/v1/accounts/search', () => {
    beforeEach(async () => {
      for (const account of mockAccounts) {
        await accountRepository.save(account);
      }
    });

    it('should search by account type - REQ-010', async () => {
      const response = await request(app)
        .post('/api/v1/accounts/search')
        .set(createAuthHeader())
        .send({ accountType: 'credit' });

      expect(response.status).toBe(200);
      expect(response.body.data.every((a: any) => a.accountType === 'credit')).toBe(true);
      expect(response.body.meta).toBeDefined();
    });

    it('should search by status and include closed accounts by default - REQ-022', async () => {
      const response = await request(app)
        .post('/api/v1/accounts/search')
        .set(createAuthHeader())
        .send({});

      expect(response.status).toBe(200);
      const closedAccounts = response.body.data.filter((a: any) => a.status === 'closed');
      expect(closedAccounts.length).toBeGreaterThan(0);
    });

    it('should search by consumer name - REQ-010', async () => {
      const response = await request(app)
        .post('/api/v1/accounts/search')
        .set(createAuthHeader())
        .send({ consumerName: 'John' });

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBeGreaterThan(0);
    });

    it('should paginate results', async () => {
      const response = await request(app)
        .post('/api/v1/accounts/search')
        .set(createAuthHeader())
        .send({ page: 1, limit: 2 });

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(2);
    });
  });

  describe('GET /api/v1/accounts/:id/history', () => {
    it('should retrieve account history with date range - REQ-005, REQ-011', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      const snapshots = generateMonthlySnapshots(account.id, new Date('2024-01-01'), 6);
      for (const snapshot of snapshots) {
        await snapshotRepository.save(snapshot);
      }

      const response = await request(app)
        .get(`/api/v1/accounts/${account.id}/history`)
        .query({ startDate: '2024-01-01', endDate: '2024-03-31' })
        .set(createAuthHeader());

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(3);
      expect(response.body[0].statementDate).toContain('2024-03');
    });

    it('should enforce role-based history limits - REQ-009', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      const snapshots = generateMonthlySnapshots(account.id, new Date('2023-01-01'), 12);
      for (const snapshot of snapshots) {
        await snapshotRepository.save(snapshot);
      }

      const response = await request(app)
        .get(`/api/v1/accounts/${account.id}/history`)
        .set(createAuthHeader('CUSTOMER_SERVICE'));

      expect(response.status).toBe(200);
      // CUSTOMER_SERVICE should only see 3 months of history
      expect(response.body.length).toBeLessThanOrEqual(3);
    });

    it('should validate date range parameters', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      const response = await request(app)
        .get(`/api/v1/accounts/${account.id}/history`)
        .query({ startDate: 'invalid-date' })
        .set(createAuthHeader());

      expectValidationError(response);
    });
  });
});