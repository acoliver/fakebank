import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { DataSource } from 'typeorm';
import { Consumer } from '@models/Consumer';
import { Account } from '@models/Account';
import { PublicRecord } from '@models/PublicRecord';
import { Inquiry } from '@models/Inquiry';
import { Employment } from '@models/Employment';
import { AppDataSource } from '@database/connection';
import { setTestDataSource } from '../setup';

describe('Consumer Entity', () => {
  let dataSource: DataSource;
  let consumerRepo: any;

  beforeEach(async () => {
    dataSource = new DataSource({
      type: 'sqlite',
      database: ':memory:',
      synchronize: true,
      entities: [Consumer, Account, PublicRecord, Inquiry, Employment]
    });
    await dataSource.initialize();
    setTestDataSource(dataSource);
    consumerRepo = dataSource.getRepository(Consumer);
  });

  afterEach(async () => {
    await dataSource.destroy();
  });

  describe('Entity Validation', () => {
    it('should create a consumer with required fields', async () => {
      // REQ-007: SSN serves as primary key
      const consumer = consumerRepo.create({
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

      const saved = await consumerRepo.save(consumer);
      expect(saved.ssn).toBe('123-45-6789');
      expect(saved.firstName).toBe('John');
      expect(saved.lastName).toBe('Doe');
      expect(saved.creditScore).toBe(700);
    });

    it('should enforce SSN as primary key', async () => {
      // REQ-007: SSN serves as primary key - same SSN always returns same credit score and history
      const consumer1 = consumerRepo.create({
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
      await consumerRepo.save(consumer1);

      const consumer2 = consumerRepo.create({
        ssn: '123-45-6789',
        firstName: 'Jane',
        lastName: 'Smith',
        dateOfBirth: new Date('1985-01-01'),
        currentAddressStreet: '456 Elm St',
        currentAddressCity: 'Other City',
        currentAddressState: 'NY',
        currentAddressZipCode: '54321',
        creditScore: 800
      });

      await expect(consumerRepo.save(consumer2)).rejects.toThrow();
    });

    it('should allow optional fields', async () => {
      const consumer = consumerRepo.create({
        ssn: '987-65-4321',
        firstName: 'Jane',
        lastName: 'Smith',
        middleName: 'Marie',
        dateOfBirth: new Date('1985-05-15'),
        currentAddressStreet: '456 Elm St',
        currentAddressCity: 'Other City',
        currentAddressState: 'NY',
        currentAddressZipCode: '54321',
        currentAddressMoveInDate: new Date('2020-01-01'),
        phoneNumber: '555-123-4567',
        email: 'jane.smith@example.com',
        creditScore: 750
      });

      const saved = await consumerRepo.save(consumer);
      expect(saved.middleName).toBe('Marie');
      expect(saved.phoneNumber).toBe('555-123-4567');
      expect(saved.email).toBe('jane.smith@example.com');
    });
  });

  describe('Relationships', () => {
    it('should establish one-to-many relationship with accounts', async () => {
      // REQ-011: Credit accounts must include various types
      const consumer = consumerRepo.create({
        ssn: '111-22-3333',
        firstName: 'Test',
        lastName: 'User',
        dateOfBirth: new Date('1990-01-01'),
        currentAddressStreet: '789 Test St',
        currentAddressCity: 'Test City',
        currentAddressState: 'TX',
        currentAddressZipCode: '11111',
        creditScore: 650
      });
      await consumerRepo.save(consumer);

      const accountRepo = dataSource.getRepository(Account);
      const account = accountRepo.create({
        accountNumber: 'ACC123',
        type: 'CREDIT_CARD',
        creditor: 'Test Bank',
        status: 'OPEN',
        balance: 1000,
        creditLimit: 5000,
        openDate: new Date('2020-01-01'),
        consumerSsn: consumer.ssn
      });
      await accountRepo.save(account);

      const loaded = await consumerRepo.findOne({
        where: { ssn: consumer.ssn },
        relations: ['accounts']
      });

      expect(loaded?.accounts).toHaveLength(1);
      expect(loaded?.accounts[0].accountNumber).toBe('ACC123');
    });

    it('should establish one-to-many relationship with public records', async () => {
      // REQ-012: Public records must include various types
      const consumer = consumerRepo.create({
        ssn: '222-33-4444',
        firstName: 'Record',
        lastName: 'Test',
        dateOfBirth: new Date('1985-06-15'),
        currentAddressStreet: '321 Record Ave',
        currentAddressCity: 'Record City',
        currentAddressState: 'FL',
        currentAddressZipCode: '22222',
        creditScore: 550
      });
      await consumerRepo.save(consumer);

      const recordRepo = dataSource.getRepository(PublicRecord);
      const record = recordRepo.create({
        type: 'TAX_LIEN',
        filingDate: new Date('2021-01-01'),
        amount: 5000,
        status: 'ACTIVE',
        consumerSsn: consumer.ssn
      });
      await recordRepo.save(record);

      const loaded = await consumerRepo.findOne({
        where: { ssn: consumer.ssn },
        relations: ['publicRecords']
      });

      expect(loaded?.publicRecords).toHaveLength(1);
      expect(loaded?.publicRecords[0].type).toBe('TAX_LIEN');
    });

    it('should establish one-to-many relationship with inquiries', async () => {
      // REQ-006: Hard pulls must record an inquiry entry
      const consumer = consumerRepo.create({
        ssn: '333-44-5555',
        firstName: 'Inquiry',
        lastName: 'Test',
        dateOfBirth: new Date('1975-12-25'),
        currentAddressStreet: '654 Inquiry Ln',
        currentAddressCity: 'Inquiry City',
        currentAddressState: 'WA',
        currentAddressZipCode: '33333',
        creditScore: 720
      });
      await consumerRepo.save(consumer);

      const inquiryRepo = dataSource.getRepository(Inquiry);
      const inquiry = inquiryRepo.create({
        creditor: 'FakeBank',
        type: 'HARD',
        date: new Date(),
        purpose: 'hard pull',
        consumerSsn: consumer.ssn
      });
      await inquiryRepo.save(inquiry);

      const loaded = await consumerRepo.findOne({
        where: { ssn: consumer.ssn },
        relations: ['inquiries']
      });

      expect(loaded?.inquiries).toHaveLength(1);
      expect(loaded?.inquiries[0].creditor).toBe('FakeBank');
    });

    it('should establish one-to-many relationship with employment history', async () => {
      // REQ-010: Include employment history (last 3 employers) and current income data
      const consumer = consumerRepo.create({
        ssn: '444-55-6666',
        firstName: 'Employment',
        lastName: 'Test',
        dateOfBirth: new Date('1982-03-10'),
        currentAddressStreet: '987 Work St',
        currentAddressCity: 'Work City',
        currentAddressState: 'OR',
        currentAddressZipCode: '44444',
        creditScore: 680
      });
      await consumerRepo.save(consumer);

      const employmentRepo = dataSource.getRepository(Employment);
      const employment = employmentRepo.create({
        employer: 'Test Corp',
        position: 'Developer',
        startDate: new Date('2020-01-01'),
        annualIncome: 75000,
        consumerSsn: consumer.ssn
      });
      await employmentRepo.save(employment);

      const loaded = await consumerRepo.findOne({
        where: { ssn: consumer.ssn },
        relations: ['employmentHistory']
      });

      expect(loaded?.employmentHistory).toHaveLength(1);
      expect(loaded?.employmentHistory[0].employer).toBe('Test Corp');
    });
  });

  describe('Data Integrity', () => {
    it('should maintain credit score within valid range', async () => {
      // REQ-008: Generate 500 test consumers with realistic credit score distribution (300-850 FICO range)
      const consumer = consumerRepo.create({
        ssn: '555-66-7777',
        firstName: 'Score',
        lastName: 'Test',
        dateOfBirth: new Date('1995-07-20'),
        currentAddressStreet: '147 Score Rd',
        currentAddressCity: 'Score City',
        currentAddressState: 'NV',
        currentAddressZipCode: '55555',
        creditScore: 850
      });

      const saved = await consumerRepo.save(consumer);
      expect(saved.creditScore).toBeGreaterThanOrEqual(300);
      expect(saved.creditScore).toBeLessThanOrEqual(850);
    });

    it('should track timestamps', async () => {
      const consumer = consumerRepo.create({
        ssn: '666-77-8888',
        firstName: 'Time',
        lastName: 'Stamp',
        dateOfBirth: new Date('1988-11-11'),
        currentAddressStreet: '258 Time Ave',
        currentAddressCity: 'Time City',
        currentAddressState: 'AZ',
        currentAddressZipCode: '66666',
        creditScore: 700
      });

      const saved = await consumerRepo.save(consumer);
      expect(saved.createdAt).toBeInstanceOf(Date);
      expect(saved.updatedAt).toBeInstanceOf(Date);
    });
  });
});