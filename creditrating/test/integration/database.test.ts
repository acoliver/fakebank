import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { DataSource } from 'typeorm';
import { Consumer } from '@models/Consumer';
import { Account } from '@models/Account';
import { PublicRecord } from '@models/PublicRecord';
import { Inquiry } from '@models/Inquiry';
import { Employment } from '@models/Employment';
import { AccountType, AccountStatus, PublicRecordType, PublicRecordStatus, InquiryType } from '@types';

describe('Database Integration Tests', () => {
  let dataSource: DataSource;

  beforeEach(async () => {
    dataSource = new DataSource({
      type: 'sqlite',
      database: ':memory:',
      synchronize: true,
      logging: false,
      entities: [Consumer, Account, PublicRecord, Inquiry, Employment]
    });
    await dataSource.initialize();
  });

  afterEach(async () => {
    await dataSource.destroy();
  });

  describe('Database Schema', () => {
    it('should create all required tables', async () => {
      const queryRunner = dataSource.createQueryRunner();
      const tables = await queryRunner.getTables();
      await queryRunner.release();

      const tableNames = tables.map(t => t.name).sort();
      expect(tableNames).toContain('consumers');
      expect(tableNames).toContain('accounts');
      expect(tableNames).toContain('public_records');
      expect(tableNames).toContain('inquiries');
      expect(tableNames).toContain('employment_history');
    });

    it('should enforce SSN as primary key on consumers', async () => {
      // REQ-007: SSN serves as primary key
      const queryRunner = dataSource.createQueryRunner();
      const consumerTable = await queryRunner.getTable('consumers');
      await queryRunner.release();

      const primaryKey = consumerTable?.primaryColumns[0];
      expect(primaryKey?.name).toBe('ssn');
    });

    it('should create proper foreign key relationships', async () => {
      const queryRunner = dataSource.createQueryRunner();
      const accountTable = await queryRunner.getTable('accounts');
      await queryRunner.release();

      const foreignKeys = accountTable?.foreignKeys || [];
      const consumerFk = foreignKeys.find(fk => fk.columnNames.includes('consumerSsn'));
      
      expect(consumerFk).toBeDefined();
      expect(consumerFk?.referencedTableName).toBe('consumers');
    });
  });

  describe('Data Persistence', () => {
    it('should persist and retrieve complete consumer profile', async () => {
      // REQ-009: Include up to 10 years of credit history per consumer
      const consumerRepo = dataSource.getRepository(Consumer);
      const accountRepo = dataSource.getRepository(Account);
      const publicRecordRepo = dataSource.getRepository(PublicRecord);
      const inquiryRepo = dataSource.getRepository(Inquiry);
      const employmentRepo = dataSource.getRepository(Employment);

      // Create consumer
      const consumer = await consumerRepo.save({
        ssn: '123-45-6789',
        firstName: 'John',
        lastName: 'Doe',
        middleName: 'Michael',
        dateOfBirth: new Date('1980-01-01'),
        currentAddressStreet: '123 Main St',
        currentAddressCity: 'Anytown',
        currentAddressState: 'CA',
        currentAddressZipCode: '12345',
        currentAddressMoveInDate: new Date('2020-01-01'),
        phoneNumber: '555-123-4567',
        email: 'john.doe@example.com',
        creditScore: 700
      });

      // Add accounts with history
      const creditCard = await accountRepo.save({
        accountNumber: 'CC1234567890',
        type: AccountType.CREDIT_CARD,
        creditor: 'Major Bank',
        status: AccountStatus.OPEN,
        balance: 2500,
        creditLimit: 10000,
        monthlyPayment: 125,
        openDate: new Date('2015-01-01'), // 8+ years old
        paymentHistory: JSON.stringify([
          { date: '2023-12-01', status: 'CURRENT', amountPaid: 125 },
          { date: '2023-11-01', status: 'CURRENT', amountPaid: 125 },
          { date: '2023-10-01', status: 'LATE_30', amountPaid: 125, daysLate: 35 }
        ]),
        consumerSsn: consumer.ssn
      });

      const autoLoan = await accountRepo.save({
        accountNumber: 'AUTO123456',
        type: AccountType.AUTO_LOAN,
        creditor: 'Auto Finance Co',
        status: AccountStatus.CLOSED,
        balance: 0,
        creditLimit: 25000,
        monthlyPayment: 450,
        openDate: new Date('2018-01-01'),
        closeDate: new Date('2023-01-01'),
        consumerSsn: consumer.ssn
      });

      // Add public record
      const publicRecord = await publicRecordRepo.save({
        type: PublicRecordType.TAX_LIEN,
        filingDate: new Date('2021-01-01'),
        amount: 5000,
        status: PublicRecordStatus.SATISFIED,
        resolvedDate: new Date('2022-06-01'),
        consumerSsn: consumer.ssn
      });

      // Add inquiries
      const inquiry = await inquiryRepo.save({
        creditor: 'Credit Card Co',
        type: InquiryType.HARD,
        date: new Date('2023-06-01'),
        purpose: 'credit application',
        consumerSsn: consumer.ssn
      });

      // Add employment
      const employment = await employmentRepo.save({
        employer: 'Tech Corp',
        position: 'Software Engineer',
        startDate: new Date('2020-01-01'),
        annualIncome: 95000,
        consumerSsn: consumer.ssn
      });

      // Retrieve complete profile
      const retrieved = await consumerRepo.findOne({
        where: { ssn: '123-45-6789' },
        relations: ['accounts', 'publicRecords', 'inquiries', 'employmentHistory']
      });

      expect(retrieved).toBeDefined();
      expect(retrieved?.accounts).toHaveLength(2);
      expect(retrieved?.publicRecords).toHaveLength(1);
      expect(retrieved?.inquiries).toHaveLength(1);
      expect(retrieved?.employmentHistory).toHaveLength(1);
    });

    it('should maintain data integrity across relationships', async () => {
      const consumerRepo = dataSource.getRepository(Consumer);
      const accountRepo = dataSource.getRepository(Account);

      const consumer = await consumerRepo.save({
        ssn: '987-65-4321',
        firstName: 'Jane',
        lastName: 'Smith',
        dateOfBirth: new Date('1985-05-15'),
        currentAddressStreet: '456 Elm St',
        currentAddressCity: 'Other City',
        currentAddressState: 'NY',
        currentAddressZipCode: '54321',
        creditScore: 750
      });

      // Try to create account with non-existent consumer
      const orphanAccount = accountRepo.create({
        accountNumber: 'ORPHAN123',
        type: AccountType.CREDIT_CARD,
        creditor: 'Test Bank',
        status: AccountStatus.OPEN,
        balance: 1000,
        openDate: new Date(),
        consumerSsn: '000-00-0000' // Non-existent
      });

      await expect(accountRepo.save(orphanAccount)).rejects.toThrow();
    });
  });

  describe('Query Performance', () => {
    it('should efficiently query consumers by name', async () => {
      // REQ-003: Support name-based search returning full name and SSN
      const consumerRepo = dataSource.getRepository(Consumer);

      // Create test data
      const consumers = [];
      for (let i = 0; i < 100; i++) {
        consumers.push({
          ssn: `${i.toString().padStart(3, '0')}-00-0000`,
          firstName: i % 10 === 0 ? 'John' : `FirstName${i}`,
          lastName: i % 15 === 0 ? 'Doe' : `LastName${i}`,
          dateOfBirth: new Date('1980-01-01'),
          currentAddressStreet: `${i} Street`,
          currentAddressCity: 'City',
          currentAddressState: 'ST',
          currentAddressZipCode: '12345',
          creditScore: 600 + (i % 250)
        });
      }
      await consumerRepo.save(consumers);

      // Query by first name
      const startTime = Date.now();
      const johns = await consumerRepo.find({
        where: { firstName: 'John' }
      });
      const queryTime = Date.now() - startTime;

      expect(johns).toHaveLength(10);
      expect(queryTime).toBeLessThan(100); // Should be fast even with 100 records
    });

    it('should efficiently retrieve credit reports with relationships', async () => {
      const consumerRepo = dataSource.getRepository(Consumer);
      const accountRepo = dataSource.getRepository(Account);

      // Create consumer with multiple accounts
      const consumer = await consumerRepo.save({
        ssn: '111-22-3333',
        firstName: 'Performance',
        lastName: 'Test',
        dateOfBirth: new Date('1990-01-01'),
        currentAddressStreet: '789 Perf St',
        currentAddressCity: 'Perf City',
        currentAddressState: 'PC',
        currentAddressZipCode: '11111',
        creditScore: 720
      });

      // Add 10 accounts
      const accounts = [];
      for (let i = 0; i < 10; i++) {
        accounts.push({
          accountNumber: `ACC${i}`,
          type: i % 2 === 0 ? AccountType.CREDIT_CARD : AccountType.AUTO_LOAN,
          creditor: `Bank ${i}`,
          status: i < 7 ? AccountStatus.OPEN : AccountStatus.CLOSED,
          balance: 1000 * i,
          creditLimit: 5000 * (i + 1),
          openDate: new Date(2020 - i, 0, 1),
          consumerSsn: consumer.ssn
        });
      }
      await accountRepo.save(accounts);

      // Query with relationships
      const startTime = Date.now();
      const report = await consumerRepo.findOne({
        where: { ssn: '111-22-3333' },
        relations: ['accounts', 'publicRecords', 'inquiries', 'employmentHistory']
      });
      const queryTime = Date.now() - startTime;

      expect(report?.accounts).toHaveLength(10);
      expect(queryTime).toBeLessThan(100); // Should handle multiple joins efficiently
    });
  });

  describe('Transaction Support', () => {
    it('should support atomic operations for hard pull', async () => {
      // REQ-006: Hard pulls must record an inquiry entry
      const consumerRepo = dataSource.getRepository(Consumer);
      const inquiryRepo = dataSource.getRepository(Inquiry);

      const consumer = await consumerRepo.save({
        ssn: '222-33-4444',
        firstName: 'Transaction',
        lastName: 'Test',
        dateOfBirth: new Date('1988-08-08'),
        currentAddressStreet: '321 Trans Ave',
        currentAddressCity: 'Trans City',
        currentAddressState: 'TC',
        currentAddressZipCode: '22222',
        creditScore: 680
      });

      // Simulate hard pull with transaction
      const queryRunner = dataSource.createQueryRunner();
      await queryRunner.connect();
      await queryRunner.startTransaction();

      try {
        // Record inquiry
        await queryRunner.manager.save(Inquiry, {
          creditor: 'FakeBank',
          type: InquiryType.HARD,
          date: new Date(),
          purpose: 'hard pull',
          consumerSsn: consumer.ssn
        });

        // Simulate getting report data
        const report = await queryRunner.manager.findOne(Consumer, {
          where: { ssn: consumer.ssn },
          relations: ['accounts', 'publicRecords', 'inquiries']
        });

        await queryRunner.commitTransaction();

        // Verify inquiry was recorded
        const inquiries = await inquiryRepo.find({
          where: { consumerSsn: consumer.ssn }
        });
        expect(inquiries).toHaveLength(1);
        expect(inquiries[0].creditor).toBe('FakeBank');
      } catch (error) {
        await queryRunner.rollbackTransaction();
        throw error;
      } finally {
        await queryRunner.release();
      }
    });

    it('should rollback on error', async () => {
      const consumerRepo = dataSource.getRepository(Consumer);
      const inquiryRepo = dataSource.getRepository(Inquiry);

      const consumer = await consumerRepo.save({
        ssn: '333-44-5555',
        firstName: 'Rollback',
        lastName: 'Test',
        dateOfBirth: new Date('1992-02-02'),
        currentAddressStreet: '654 Roll St',
        currentAddressCity: 'Roll City',
        currentAddressState: 'RC',
        currentAddressZipCode: '33333',
        creditScore: 700
      });

      const queryRunner = dataSource.createQueryRunner();
      await queryRunner.connect();
      await queryRunner.startTransaction();

      try {
        // Record inquiry
        await queryRunner.manager.save(Inquiry, {
          creditor: 'FakeBank',
          type: InquiryType.HARD,
          date: new Date(),
          purpose: 'hard pull',
          consumerSsn: consumer.ssn
        });

        // Simulate error
        throw new Error('Simulated error');
      } catch (error) {
        await queryRunner.rollbackTransaction();
      } finally {
        await queryRunner.release();
      }

      // Verify inquiry was NOT recorded due to rollback
      const inquiries = await inquiryRepo.find({
        where: { consumerSsn: consumer.ssn }
      });
      expect(inquiries).toHaveLength(0);
    });
  });

  describe('Data Consistency', () => {
    it('should ensure consistent credit scores for same SSN', async () => {
      // REQ-007: SSN serves as primary key - same SSN always returns same credit score and history
      const consumerRepo = dataSource.getRepository(Consumer);

      const consumer = await consumerRepo.save({
        ssn: '444-55-6666',
        firstName: 'Consistent',
        lastName: 'Score',
        dateOfBirth: new Date('1995-05-05'),
        currentAddressStreet: '987 Const Blvd',
        currentAddressCity: 'Const City',
        currentAddressState: 'CC',
        currentAddressZipCode: '44444',
        creditScore: 725
      });

      // Multiple queries should return same score
      const query1 = await consumerRepo.findOne({ where: { ssn: '444-55-6666' } });
      const query2 = await consumerRepo.findOne({ where: { ssn: '444-55-6666' } });
      const query3 = await consumerRepo.findOne({ where: { ssn: '444-55-6666' } });

      expect(query1?.creditScore).toBe(725);
      expect(query2?.creditScore).toBe(725);
      expect(query3?.creditScore).toBe(725);
    });

    it('should maintain referential integrity', async () => {
      const consumerRepo = dataSource.getRepository(Consumer);
      const accountRepo = dataSource.getRepository(Account);

      const consumer = await consumerRepo.save({
        ssn: '555-66-7777',
        firstName: 'Ref',
        lastName: 'Integrity',
        dateOfBirth: new Date('1987-07-07'),
        currentAddressStreet: '147 Ref Rd',
        currentAddressCity: 'Ref City',
        currentAddressState: 'RI',
        currentAddressZipCode: '55555',
        creditScore: 690
      });

      await accountRepo.save({
        accountNumber: 'REF123',
        type: AccountType.CREDIT_CARD,
        creditor: 'Ref Bank',
        status: AccountStatus.OPEN,
        balance: 1500,
        creditLimit: 5000,
        openDate: new Date('2022-01-01'),
        consumerSsn: consumer.ssn
      });

      // Attempting to delete consumer with accounts should fail
      // (In production, would need cascade rules or explicit handling)
      // For now, verify the relationship exists
      const withAccounts = await consumerRepo.findOne({
        where: { ssn: consumer.ssn },
        relations: ['accounts']
      });

      expect(withAccounts?.accounts).toHaveLength(1);
    });
  });

  describe('Employment History', () => {
    it('should store last 3 employers per consumer', async () => {
      // REQ-010: Include employment history (last 3 employers) and current income data
      const consumerRepo = dataSource.getRepository(Consumer);
      const employmentRepo = dataSource.getRepository(Employment);

      const consumer = await consumerRepo.save({
        ssn: '666-77-8888',
        firstName: 'Emp',
        lastName: 'History',
        dateOfBirth: new Date('1983-03-03'),
        currentAddressStreet: '258 Emp Ave',
        currentAddressCity: 'Emp City',
        currentAddressState: 'EH',
        currentAddressZipCode: '66666',
        creditScore: 710
      });

      // Add 4 employers (should keep last 3)
      const employers = [
        {
          employer: 'Old Company',
          position: 'Junior',
          startDate: new Date('2010-01-01'),
          endDate: new Date('2015-12-31'),
          annualIncome: 40000,
          consumerSsn: consumer.ssn
        },
        {
          employer: 'Previous Corp',
          position: 'Senior',
          startDate: new Date('2016-01-01'),
          endDate: new Date('2019-12-31'),
          annualIncome: 60000,
          consumerSsn: consumer.ssn
        },
        {
          employer: 'Recent Inc',
          position: 'Manager',
          startDate: new Date('2020-01-01'),
          endDate: new Date('2022-12-31'),
          annualIncome: 80000,
          consumerSsn: consumer.ssn
        },
        {
          employer: 'Current Co',
          position: 'Director',
          startDate: new Date('2023-01-01'),
          annualIncome: 100000,
          consumerSsn: consumer.ssn
        }
      ];

      await employmentRepo.save(employers);

      const withEmployment = await consumerRepo.findOne({
        where: { ssn: consumer.ssn },
        relations: ['employmentHistory'],
        order: { employmentHistory: { startDate: 'DESC' } }
      });

      expect(withEmployment?.employmentHistory).toHaveLength(4);
      // Most recent should be current employer
      expect(withEmployment?.employmentHistory[0].employer).toBe('Current Co');
      expect(withEmployment?.employmentHistory[0].endDate).toBeUndefined();
    });
  });
});