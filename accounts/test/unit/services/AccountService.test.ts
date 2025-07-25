import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AccountService } from '@services/AccountService';
import { Account } from '@models/Account';
import { AccountSnapshot } from '@models/AccountSnapshot';
import { createTestDatabase, closeTestDatabase, clearTestDatabase, getTestDataSource } from '../../utils/testDatabase';
import { mockAccounts, createMockAccount } from '../../fixtures/accounts';
import { mockSnapshots, generateMonthlySnapshots } from '../../fixtures/snapshots';
import { NotFoundError, ValidationError } from '@utils/errors';

describe('AccountService', () => {
  let accountService: AccountService;
  let accountRepository: any;
  let snapshotRepository: any;

  beforeEach(async () => {
    await createTestDatabase();
    const dataSource = getTestDataSource();
    accountRepository = dataSource.getRepository(Account);
    snapshotRepository = dataSource.getRepository(AccountSnapshot);
    
    // Mock the repositories on the service
    accountService = new AccountService();
    (accountService as any).accountRepository = accountRepository;
    (accountService as any).snapshotRepository = snapshotRepository;
  });

  afterEach(async () => {
    await clearTestDatabase();
    await closeTestDatabase();
  });

  describe('createAccount', () => {
    it('should create a new account with generated account number - REQ-001', async () => {
      const accountData = {
        consumerId: 'C-123-456-789',
        accountType: 'checking' as const,
        metadata: {
          accountSubtype: 'checking',
          overdraftProtection: true,
          minimumBalance: 100,
          monthlyFee: 10,
        },
      };

      const result = await accountService.createAccount(accountData);

      expect(result).toBeDefined();
      expect(result.consumerId).toBe(accountData.consumerId);
      expect(result.accountType).toBe(accountData.accountType);
      expect(result.accountNumber).toMatch(/^\d{10}$/); // REQ-004: 10-digit bank account
      expect(result.status).toBe('active');
      expect(result.metadata).toEqual(accountData.metadata);
    });

    it('should generate correct account number format for credit cards - REQ-004', async () => {
      const accountData = {
        consumerId: 'C-123-456-789',
        accountType: 'credit' as const,
        metadata: {
          issuer: 'visa',
          creditLimit: 5000,
          apr: 18.99,
          annualFee: 0,
          expiryDate: '12/28',
          cvv: '123',
        },
      };

      const result = await accountService.createAccount(accountData);

      expect(result.accountNumber).toMatch(/^4\d{15}$/); // Visa starts with 4
      expect(result.accountNumber).toHaveLength(16);
    });

    it('should generate correct account number format for investment accounts - REQ-004', async () => {
      const iraData = {
        consumerId: 'C-123-456-789',
        accountType: 'ira' as const,
        metadata: {
          accountSubtype: 'ira',
          vestingSchedule: 'immediate',
        },
      };

      const result = await accountService.createAccount(iraData);
      expect(result.accountNumber).toMatch(/^IRA-\d{6}$/);
    });

    it('should store metadata as JSON - REQ-002', async () => {
      const accountData = {
        consumerId: 'C-123-456-789',
        accountType: 'mortgage' as const,
        metadata: {
          propertyAddress: '123 Main St',
          loanAmount: 350000,
          interestRate: 3.75,
          termMonths: 360,
        },
      };

      const result = await accountService.createAccount(accountData);
      const saved = await accountRepository.findOne({ where: { id: result.id } });

      expect(saved.metadata).toEqual(accountData.metadata);
    });
  });

  describe('getAccountById', () => {
    it('should retrieve account by ID', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      const result = await accountService.getAccountById(account.id);

      expect(result).toBeDefined();
      expect(result.id).toBe(account.id);
      expect(result.accountNumber).toBe(account.accountNumber);
    });

    it('should return null for non-existent account', async () => {
      const result = await accountService.getAccountById('non-existent-id');
      expect(result).toBeNull();
    });
  });

  describe('getAccountByNumber', () => {
    it('should retrieve account by account number', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      const result = await accountService.getAccountByNumber(account.accountNumber);

      expect(result).toBeDefined();
      expect(result.accountNumber).toBe(account.accountNumber);
    });

    it('should return null for non-existent account number', async () => {
      const result = await accountService.getAccountByNumber('9999999999');
      expect(result).toBeNull();
    });
  });

  describe('getAccountsByConsumer', () => {
    it('should retrieve all accounts for a consumer - REQ-010', async () => {
      const consumerId = 'C-123-456-789';
      const consumerAccounts = mockAccounts.filter(a => a.consumerId === consumerId);
      
      for (const account of consumerAccounts) {
        await accountRepository.save(account);
      }

      const results = await accountService.getAccountsByConsumer(consumerId);

      expect(results).toHaveLength(consumerAccounts.length);
      expect(results.every(a => a.consumerId === consumerId)).toBe(true);
    });

    it('should return empty array for consumer with no accounts', async () => {
      const results = await accountService.getAccountsByConsumer('C-000-000-000');
      expect(results).toEqual([]);
    });
  });

  describe('updateAccount', () => {
    it('should update account status', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      const updated = await accountService.updateAccount(account.id, {
        status: 'suspended',
      });

      expect(updated.status).toBe('suspended');
      expect(updated.updatedAt.getTime()).toBeGreaterThan(account.updatedAt.getTime());
    });

    it('should update account metadata', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      const newMetadata = { ...account.metadata, creditLimit: 10000 };
      const updated = await accountService.updateAccount(account.id, {
        metadata: newMetadata,
      });

      expect(updated.metadata).toEqual(newMetadata);
    });

    it('should set closedDate when status changes to closed', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      const updated = await accountService.updateAccount(account.id, {
        status: 'closed',
      });

      expect(updated.status).toBe('closed');
      expect(updated.closedDate).toBeDefined();
    });

    it('should throw NotFoundError for non-existent account', async () => {
      await expect(
        accountService.updateAccount('non-existent-id', { status: 'suspended' })
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('searchAccounts', () => {
    beforeEach(async () => {
      for (const account of mockAccounts) {
        await accountRepository.save(account);
      }
    });

    it('should search by account type - REQ-010', async () => {
      const results = await accountService.searchAccounts(
        { accountType: 'credit' },
        { page: 1, limit: 10 }
      );

      expect(results.data.every(a => a.accountType === 'credit')).toBe(true);
      expect(results.meta.total).toBeGreaterThan(0);
    });

    it('should search by status', async () => {
      const results = await accountService.searchAccounts(
        { status: 'active' },
        { page: 1, limit: 10 }
      );

      expect(results.data.every(a => a.status === 'active')).toBe(true);
    });

    it('should include closed accounts by default - REQ-022', async () => {
      const results = await accountService.searchAccounts(
        {},
        { page: 1, limit: 20 }
      );

      const closedAccounts = results.data.filter(a => a.status === 'closed');
      expect(closedAccounts.length).toBeGreaterThan(0);
    });

    it('should paginate results correctly', async () => {
      const page1 = await accountService.searchAccounts(
        {},
        { page: 1, limit: 2 }
      );
      const page2 = await accountService.searchAccounts(
        {},
        { page: 2, limit: 2 }
      );

      expect(page1.data).toHaveLength(2);
      expect(page2.data).toHaveLength(2);
      expect(page1.data[0].id).not.toBe(page2.data[0].id);
      expect(page1.meta.page).toBe(1);
      expect(page2.meta.page).toBe(2);
    });
  });

  describe('getAccountHistory', () => {
    it('should retrieve account snapshots within date range - REQ-005, REQ-011', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      const snapshots = generateMonthlySnapshots(account.id, new Date('2024-01-01'), 6);
      for (const snapshot of snapshots) {
        await snapshotRepository.save(snapshot);
      }

      const history = await accountService.getAccountHistory(account.id, {
        startDate: '2024-01-01',
        endDate: '2024-03-31',
      });

      // Filter snapshots to only those within the date range
      const filteredSnapshots = snapshots.filter(s => {
        const date = new Date(s.statementDate);
        return date >= new Date('2024-01-01') && date <= new Date('2024-03-31');
      });
      
      expect(history).toHaveLength(filteredSnapshots.length);
      
      // Check dates are in descending order
      for (let i = 1; i < history.length; i++) {
        expect(new Date(history[i].statementDate).getTime()).toBeLessThanOrEqual(
          new Date(history[i-1].statementDate).getTime()
        );
      }
    });

    it('should limit results when limit parameter provided', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      const snapshots = generateMonthlySnapshots(account.id, new Date('2024-01-01'), 12);
      for (const snapshot of snapshots) {
        await snapshotRepository.save(snapshot);
      }

      const history = await accountService.getAccountHistory(account.id, {
        limit: 5,
      });

      expect(history).toHaveLength(5);
    });

    it('should return snapshots in descending date order', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      const snapshots = generateMonthlySnapshots(account.id, new Date('2024-01-01'), 3);
      for (const snapshot of snapshots) {
        await snapshotRepository.save(snapshot);
      }

      const history = await accountService.getAccountHistory(account.id, {});

      // Check that dates are in descending order
      expect(history).toHaveLength(3);
      expect(new Date(history[0].statementDate).getTime()).toBeGreaterThan(
        new Date(history[1].statementDate).getTime()
      );
      expect(new Date(history[1].statementDate).getTime()).toBeGreaterThan(
        new Date(history[2].statementDate).getTime()
      );
    });
  });

  describe('createSnapshot', () => {
    it('should create a monthly snapshot - REQ-005', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      const snapshotData = {
        statementDate: new Date('2024-01-15'),
        statementBalance: 2500.00,
        paymentAmount: 100.00,
        interestCharged: 35.25,
        feesCharged: 0,
        accountStatus: 'active' as const,
      };

      const result = await accountService.createSnapshot(account.id, snapshotData);

      expect(result).toBeDefined();
      expect(result.accountId).toBe(account.id);
      expect(result.statementBalance).toBe(snapshotData.statementBalance);
      // Compare dates as ISO strings to avoid timezone issues
      expect(result.statementDate.toISOString().split('T')[0]).toBe(
        snapshotData.statementDate.toISOString().split('T')[0]
      );
    });

    it('should validate statement date is on 15th or next business day - REQ-006', async () => {
      const account = createMockAccount();
      await accountRepository.save(account);

      // If 15th is a weekend, should adjust to next business day
      const snapshot = await accountService.createSnapshot(account.id, {
        statementDate: new Date('2024-06-15'), // Saturday
        statementBalance: 1000,
        accountStatus: 'active' as const,
      });

      expect(snapshot.statementDate.getDate()).toBe(17); // Monday
    });
  });

  describe('generateAccountNumber', () => {
    it('should generate valid credit card numbers with Luhn validation - REQ-004', async () => {
      const visaNumber = await accountService.generateAccountNumber('credit');
      expect(visaNumber).toMatch(/^4\d{15}$/);
      // Validate Luhn algorithm
      const isValid = validateLuhn(visaNumber);
      expect(isValid).toBe(true);
    });

    it('should generate 10-digit bank account numbers - REQ-004', async () => {
      const checkingNumber = await accountService.generateAccountNumber('checking');
      const savingsNumber = await accountService.generateAccountNumber('savings');
      
      expect(checkingNumber).toMatch(/^\d{10}$/);
      expect(savingsNumber).toMatch(/^\d{10}$/);
    });

    it('should generate prefixed investment account numbers - REQ-004', async () => {
      const iraNumber = await accountService.generateAccountNumber('ira');
      const fourOhOneKNumber = await accountService.generateAccountNumber('401k');
      
      expect(iraNumber).toMatch(/^IRA-\d{6}$/);
      expect(fourOhOneKNumber).toMatch(/^401K-\d{5}$/);
    });

    it('should generate prefixed mortgage account numbers - REQ-004', async () => {
      const mortgageNumber = await accountService.generateAccountNumber('mortgage');
      expect(mortgageNumber).toMatch(/^MTG-\d{6}$/);
    });
  });
});

// Helper function for Luhn validation
function validateLuhn(cardNumber: string): boolean {
  let sum = 0;
  let isEven = false;

  for (let i = cardNumber.length - 1; i >= 0; i--) {
    let digit = parseInt(cardNumber[i]);

    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    isEven = !isEven;
  }

  return sum % 10 === 0;
}