import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { DataSource } from 'typeorm';
import { Consumer } from '@models/Consumer';
import { Account } from '@models/Account';
import { AccountType, AccountStatus } from '@types';

describe('Account Entity', () => {
  let dataSource: DataSource;
  let accountRepo: any;
  let consumerRepo: any;
  let testConsumer: Consumer;

  beforeEach(async () => {
    dataSource = new DataSource({
      type: 'sqlite',
      database: ':memory:',
      synchronize: true,
      entities: [Consumer, Account]
    });
    await dataSource.initialize();
    
    accountRepo = dataSource.getRepository(Account);
    consumerRepo = dataSource.getRepository(Consumer);

    // Create a test consumer for account relationships
    testConsumer = await consumerRepo.save({
      ssn: '123-45-6789',
      firstName: 'Test',
      lastName: 'Consumer',
      dateOfBirth: new Date('1980-01-01'),
      currentAddressStreet: '123 Test St',
      currentAddressCity: 'Test City',
      currentAddressState: 'TS',
      currentAddressZipCode: '12345',
      creditScore: 700
    });
  });

  afterEach(async () => {
    await dataSource.destroy();
  });

  describe('Entity Validation', () => {
    it('should create an account with all required fields', async () => {
      // REQ-013: Each account must track required fields
      const account = accountRepo.create({
        accountNumber: 'CC1234567890',
        type: AccountType.CREDIT_CARD,
        creditor: 'Test Bank',
        status: AccountStatus.OPEN,
        balance: 2500.50,
        creditLimit: 10000,
        monthlyPayment: 125,
        openDate: new Date('2020-01-15'),
        consumerSsn: testConsumer.ssn
      });

      const saved = await accountRepo.save(account);
      expect(saved.accountNumber).toBe('CC1234567890');
      expect(saved.type).toBe(AccountType.CREDIT_CARD);
      expect(saved.creditor).toBe('Test Bank');
      expect(saved.status).toBe(AccountStatus.OPEN);
      expect(saved.balance).toBe(2500.50);
      expect(saved.creditLimit).toBe(10000);
      expect(saved.monthlyPayment).toBe(125);
      expect(saved.openDate).toEqual(new Date('2020-01-15'));
    });

    it('should support all account types', async () => {
      // REQ-011: Credit accounts must include: credit cards, auto loans, mortgages, student loans, personal loans
      const accountTypes = [
        AccountType.CREDIT_CARD,
        AccountType.AUTO_LOAN,
        AccountType.MORTGAGE,
        AccountType.STUDENT_LOAN,
        AccountType.PERSONAL_LOAN,
        AccountType.HOME_EQUITY,
        AccountType.OTHER
      ];

      for (const type of accountTypes) {
        const account = accountRepo.create({
          accountNumber: `TEST${type}123`,
          type: type,
          creditor: `${type} Lender`,
          status: AccountStatus.OPEN,
          balance: 1000,
          openDate: new Date('2020-01-01'),
          consumerSsn: testConsumer.ssn
        });

        const saved = await accountRepo.save(account);
        expect(saved.type).toBe(type);
      }
    });

    it('should support all account statuses', async () => {
      // REQ-013: Account status tracking
      const accountStatuses = [
        AccountStatus.OPEN,
        AccountStatus.CLOSED,
        AccountStatus.CHARGED_OFF,
        AccountStatus.COLLECTION,
        AccountStatus.SETTLED,
        AccountStatus.FORECLOSURE,
        AccountStatus.REPOSSESSION
      ];

      for (const status of accountStatuses) {
        const account = accountRepo.create({
          accountNumber: `STATUS${status}123`,
          type: AccountType.CREDIT_CARD,
          creditor: 'Test Creditor',
          status: status,
          balance: 0,
          openDate: new Date('2019-01-01'),
          closeDate: status !== AccountStatus.OPEN ? new Date('2023-01-01') : undefined,
          consumerSsn: testConsumer.ssn
        });

        const saved = await accountRepo.save(account);
        expect(saved.status).toBe(status);
      }
    });

    it('should allow optional fields', async () => {
      // REQ-013: Optional fields like closeDate and paymentHistory
      const account = accountRepo.create({
        accountNumber: 'CLOSED123',
        type: AccountType.AUTO_LOAN,
        creditor: 'Auto Finance Co',
        status: AccountStatus.CLOSED,
        balance: 0,
        creditLimit: 25000,
        openDate: new Date('2018-06-01'),
        closeDate: new Date('2023-06-01'),
        paymentHistory: JSON.stringify([
          { date: '2023-05-01', status: 'CURRENT', amountPaid: 450 },
          { date: '2023-04-01', status: 'CURRENT', amountPaid: 450 }
        ]),
        consumerSsn: testConsumer.ssn
      });

      const saved = await accountRepo.save(account);
      expect(saved.closeDate).toEqual(new Date('2023-06-01'));
      expect(saved.paymentHistory).toBeTruthy();
    });
  });

  describe('Payment History', () => {
    it('should store payment history as JSON', async () => {
      // REQ-014: Payment history must show monthly status for each account
      const paymentHistory = [
        { date: '2023-12-01', status: 'CURRENT', amountPaid: 200, amountDue: 200 },
        { date: '2023-11-01', status: 'CURRENT', amountPaid: 200, amountDue: 200 },
        { date: '2023-10-01', status: 'LATE_30', amountPaid: 200, amountDue: 200, daysLate: 35 },
        { date: '2023-09-01', status: 'CURRENT', amountPaid: 200, amountDue: 200 }
      ];

      const account = accountRepo.create({
        accountNumber: 'HISTORY123',
        type: AccountType.CREDIT_CARD,
        creditor: 'History Bank',
        status: AccountStatus.OPEN,
        balance: 3000,
        creditLimit: 5000,
        monthlyPayment: 200,
        openDate: new Date('2022-01-01'),
        paymentHistory: JSON.stringify(paymentHistory),
        consumerSsn: testConsumer.ssn
      });

      const saved = await accountRepo.save(account);
      const history = JSON.parse(saved.paymentHistory);
      expect(history).toHaveLength(4);
      expect(history[2].status).toBe('LATE_30');
      expect(history[2].daysLate).toBe(35);
    });
  });

  describe('Relationships', () => {
    it('should maintain many-to-one relationship with consumer', async () => {
      const account = accountRepo.create({
        accountNumber: 'REL123',
        type: AccountType.MORTGAGE,
        creditor: 'Mortgage Co',
        status: AccountStatus.OPEN,
        balance: 250000,
        creditLimit: 300000,
        monthlyPayment: 1500,
        openDate: new Date('2021-01-01'),
        consumerSsn: testConsumer.ssn
      });

      await accountRepo.save(account);

      const loaded = await accountRepo.findOne({
        where: { accountNumber: 'REL123' },
        relations: ['consumer']
      });

      expect(loaded?.consumer.ssn).toBe(testConsumer.ssn);
      expect(loaded?.consumer.firstName).toBe('Test');
    });
  });

  describe('Data Integrity', () => {
    it('should enforce decimal precision for monetary values', async () => {
      const account = accountRepo.create({
        accountNumber: 'DECIMAL123',
        type: AccountType.PERSONAL_LOAN,
        creditor: 'Personal Lender',
        status: AccountStatus.OPEN,
        balance: 12345.67,
        creditLimit: 20000.00,
        monthlyPayment: 543.21,
        openDate: new Date('2022-03-15'),
        consumerSsn: testConsumer.ssn
      });

      const saved = await accountRepo.save(account);
      expect(saved.balance).toBe(12345.67);
      expect(saved.creditLimit).toBe(20000.00);
      expect(saved.monthlyPayment).toBe(543.21);
    });

    it('should track timestamps', async () => {
      const account = accountRepo.create({
        accountNumber: 'TIME123',
        type: AccountType.STUDENT_LOAN,
        creditor: 'Education Lender',
        status: AccountStatus.OPEN,
        balance: 35000,
        openDate: new Date('2019-08-01'),
        consumerSsn: testConsumer.ssn
      });

      const saved = await accountRepo.save(account);
      expect(saved.createdAt).toBeInstanceOf(Date);
      expect(saved.updatedAt).toBeInstanceOf(Date);
    });

    it('should require consumer association', async () => {
      const account = accountRepo.create({
        accountNumber: 'NOCONS123',
        type: AccountType.CREDIT_CARD,
        creditor: 'Test Bank',
        status: AccountStatus.OPEN,
        balance: 1000,
        openDate: new Date('2023-01-01'),
        consumerSsn: 'non-existent-ssn'
      });

      await expect(accountRepo.save(account)).rejects.toThrow();
    });
  });
});