import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { DataSource } from 'typeorm';
import { Consumer } from '@models/Consumer';
import { PublicRecord } from '@models/PublicRecord';
import { PublicRecordType, PublicRecordStatus } from '@types';

describe('PublicRecord Entity', () => {
  let dataSource: DataSource;
  let publicRecordRepo: any;
  let consumerRepo: any;
  let testConsumer: Consumer;

  beforeEach(async () => {
    dataSource = new DataSource({
      type: 'sqlite',
      database: ':memory:',
      synchronize: true,
      entities: [Consumer, PublicRecord]
    });
    await dataSource.initialize();
    
    publicRecordRepo = dataSource.getRepository(PublicRecord);
    consumerRepo = dataSource.getRepository(Consumer);

    testConsumer = await consumerRepo.save({
      ssn: '123-45-6789',
      firstName: 'Test',
      lastName: 'Consumer',
      dateOfBirth: new Date('1980-01-01'),
      currentAddressStreet: '123 Test St',
      currentAddressCity: 'Test City',
      currentAddressState: 'TS',
      currentAddressZipCode: '12345',
      creditScore: 550
    });
  });

  afterEach(async () => {
    await dataSource.destroy();
  });

  describe('Entity Validation', () => {
    it('should create a public record with required fields', async () => {
      // REQ-012: Public records must include bankruptcies, tax liens, civil judgments, collections
      const record = publicRecordRepo.create({
        type: PublicRecordType.TAX_LIEN,
        filingDate: new Date('2021-03-15'),
        amount: 12500.00,
        status: PublicRecordStatus.ACTIVE,
        consumerSsn: testConsumer.ssn
      });

      const saved = await publicRecordRepo.save(record);
      expect(saved.type).toBe(PublicRecordType.TAX_LIEN);
      expect(saved.filingDate).toEqual(new Date('2021-03-15'));
      expect(saved.amount).toBe(12500.00);
      expect(saved.status).toBe(PublicRecordStatus.ACTIVE);
    });

    it('should support all public record types', async () => {
      // REQ-012: Public records must include: bankruptcies (Chapter 7/13), tax liens, civil judgments, collections
      const recordTypes = [
        PublicRecordType.BANKRUPTCY_CHAPTER_7,
        PublicRecordType.BANKRUPTCY_CHAPTER_13,
        PublicRecordType.TAX_LIEN,
        PublicRecordType.CIVIL_JUDGMENT,
        PublicRecordType.COLLECTION
      ];

      for (const type of recordTypes) {
        const record = publicRecordRepo.create({
          type: type,
          filingDate: new Date('2020-01-01'),
          status: PublicRecordStatus.FILED,
          consumerSsn: testConsumer.ssn
        });

        const saved = await publicRecordRepo.save(record);
        expect(saved.type).toBe(type);
      }
    });

    it('should support all public record statuses', async () => {
      const recordStatuses = [
        PublicRecordStatus.FILED,
        PublicRecordStatus.DISMISSED,
        PublicRecordStatus.DISCHARGED,
        PublicRecordStatus.SATISFIED,
        PublicRecordStatus.RELEASED,
        PublicRecordStatus.ACTIVE
      ];

      for (const status of recordStatuses) {
        const record = publicRecordRepo.create({
          type: PublicRecordType.CIVIL_JUDGMENT,
          filingDate: new Date('2019-01-01'),
          status: status,
          amount: 5000,
          consumerSsn: testConsumer.ssn
        });

        const saved = await publicRecordRepo.save(record);
        expect(saved.status).toBe(status);
      }
    });

    it('should allow optional fields', async () => {
      const record = publicRecordRepo.create({
        type: PublicRecordType.BANKRUPTCY_CHAPTER_7,
        filingDate: new Date('2020-06-01'),
        resolvedDate: new Date('2021-06-01'),
        courtName: 'US Bankruptcy Court, Central District',
        caseNumber: 'BK-2020-12345',
        status: PublicRecordStatus.DISCHARGED,
        consumerSsn: testConsumer.ssn
      });

      const saved = await publicRecordRepo.save(record);
      expect(saved.resolvedDate).toEqual(new Date('2021-06-01'));
      expect(saved.courtName).toBe('US Bankruptcy Court, Central District');
      expect(saved.caseNumber).toBe('BK-2020-12345');
    });
  });

  describe('Bankruptcy Records', () => {
    it('should handle Chapter 7 bankruptcy records', async () => {
      // REQ-012: Bankruptcies (Chapter 7/13)
      const chapter7 = publicRecordRepo.create({
        type: PublicRecordType.BANKRUPTCY_CHAPTER_7,
        filingDate: new Date('2019-01-15'),
        resolvedDate: new Date('2019-05-15'),
        courtName: 'US Bankruptcy Court',
        caseNumber: 'CH7-2019-001',
        status: PublicRecordStatus.DISCHARGED,
        consumerSsn: testConsumer.ssn
      });

      const saved = await publicRecordRepo.save(chapter7);
      expect(saved.type).toBe(PublicRecordType.BANKRUPTCY_CHAPTER_7);
      expect(saved.status).toBe(PublicRecordStatus.DISCHARGED);
    });

    it('should handle Chapter 13 bankruptcy records', async () => {
      // REQ-012: Bankruptcies (Chapter 7/13)
      const chapter13 = publicRecordRepo.create({
        type: PublicRecordType.BANKRUPTCY_CHAPTER_13,
        filingDate: new Date('2018-03-01'),
        resolvedDate: new Date('2023-03-01'),
        courtName: 'US Bankruptcy Court',
        caseNumber: 'CH13-2018-002',
        status: PublicRecordStatus.DISCHARGED,
        consumerSsn: testConsumer.ssn
      });

      const saved = await publicRecordRepo.save(chapter13);
      expect(saved.type).toBe(PublicRecordType.BANKRUPTCY_CHAPTER_13);
      const filingToResolution = saved.resolvedDate!.getTime() - saved.filingDate.getTime();
      const years = filingToResolution / (1000 * 60 * 60 * 24 * 365);
      expect(years).toBeCloseTo(5, 1); // Chapter 13 typically takes 3-5 years
    });
  });

  describe('Collections and Judgments', () => {
    it('should handle collection records', async () => {
      // REQ-012: Collections
      const collection = publicRecordRepo.create({
        type: PublicRecordType.COLLECTION,
        filingDate: new Date('2022-08-01'),
        amount: 850.00,
        status: PublicRecordStatus.ACTIVE,
        consumerSsn: testConsumer.ssn
      });

      const saved = await publicRecordRepo.save(collection);
      expect(saved.type).toBe(PublicRecordType.COLLECTION);
      expect(saved.amount).toBe(850.00);
    });

    it('should handle civil judgment records', async () => {
      // REQ-012: Civil judgments
      const judgment = publicRecordRepo.create({
        type: PublicRecordType.CIVIL_JUDGMENT,
        filingDate: new Date('2021-11-15'),
        amount: 15000.00,
        courtName: 'County Court',
        caseNumber: 'CV-2021-5678',
        status: PublicRecordStatus.SATISFIED,
        resolvedDate: new Date('2023-02-01'),
        consumerSsn: testConsumer.ssn
      });

      const saved = await publicRecordRepo.save(judgment);
      expect(saved.type).toBe(PublicRecordType.CIVIL_JUDGMENT);
      expect(saved.status).toBe(PublicRecordStatus.SATISFIED);
    });

    it('should handle tax lien records', async () => {
      // REQ-012: Tax liens
      const lien = publicRecordRepo.create({
        type: PublicRecordType.TAX_LIEN,
        filingDate: new Date('2020-04-15'),
        amount: 25000.00,
        status: PublicRecordStatus.RELEASED,
        resolvedDate: new Date('2022-04-15'),
        consumerSsn: testConsumer.ssn
      });

      const saved = await publicRecordRepo.save(lien);
      expect(saved.type).toBe(PublicRecordType.TAX_LIEN);
      expect(saved.status).toBe(PublicRecordStatus.RELEASED);
    });
  });

  describe('Relationships', () => {
    it('should maintain many-to-one relationship with consumer', async () => {
      const record = publicRecordRepo.create({
        type: PublicRecordType.COLLECTION,
        filingDate: new Date('2023-01-01'),
        amount: 500,
        status: PublicRecordStatus.ACTIVE,
        consumerSsn: testConsumer.ssn
      });

      await publicRecordRepo.save(record);

      const loaded = await publicRecordRepo.findOne({
        where: { id: record.id },
        relations: ['consumer']
      });

      expect(loaded?.consumer.ssn).toBe(testConsumer.ssn);
      expect(loaded?.consumer.firstName).toBe('Test');
    });
  });

  describe('Data Integrity', () => {
    it('should enforce decimal precision for amounts', async () => {
      const record = publicRecordRepo.create({
        type: PublicRecordType.CIVIL_JUDGMENT,
        filingDate: new Date('2022-05-01'),
        amount: 12345.67,
        status: PublicRecordStatus.FILED,
        consumerSsn: testConsumer.ssn
      });

      const saved = await publicRecordRepo.save(record);
      expect(saved.amount).toBe(12345.67);
    });

    it('should track timestamps', async () => {
      const record = publicRecordRepo.create({
        type: PublicRecordType.TAX_LIEN,
        filingDate: new Date('2023-01-01'),
        amount: 10000,
        status: PublicRecordStatus.ACTIVE,
        consumerSsn: testConsumer.ssn
      });

      const saved = await publicRecordRepo.save(record);
      expect(saved.createdAt).toBeInstanceOf(Date);
      expect(saved.updatedAt).toBeInstanceOf(Date);
    });

    it('should require consumer association', async () => {
      const record = publicRecordRepo.create({
        type: PublicRecordType.COLLECTION,
        filingDate: new Date('2023-01-01'),
        amount: 1000,
        status: PublicRecordStatus.ACTIVE,
        consumerSsn: 'non-existent-ssn'
      });

      await expect(publicRecordRepo.save(record)).rejects.toThrow();
    });
  });
});