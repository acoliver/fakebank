import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { DataSource } from 'typeorm';
import { Consumer } from '@models/Consumer';
import { Inquiry } from '@models/Inquiry';
import { InquiryType } from '@types';

describe('Inquiry Entity', () => {
  let dataSource: DataSource;
  let inquiryRepo: any;
  let consumerRepo: any;
  let testConsumer: Consumer;

  beforeEach(async () => {
    dataSource = new DataSource({
      type: 'sqlite',
      database: ':memory:',
      synchronize: true,
      entities: [Consumer, Inquiry]
    });
    await dataSource.initialize();
    
    inquiryRepo = dataSource.getRepository(Inquiry);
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
      creditScore: 700
    });
  });

  afterEach(async () => {
    await dataSource.destroy();
  });

  describe('Entity Validation', () => {
    it('should create an inquiry with required fields', async () => {
      // REQ-006: Hard pulls must record an inquiry entry with "FakeBank, hard pull, [date]"
      const inquiry = inquiryRepo.create({
        creditor: 'FakeBank',
        type: InquiryType.HARD,
        date: new Date('2023-12-01'),
        purpose: 'hard pull',
        consumerSsn: testConsumer.ssn
      });

      const saved = await inquiryRepo.save(inquiry);
      expect(saved.creditor).toBe('FakeBank');
      expect(saved.type).toBe(InquiryType.HARD);
      expect(saved.date).toEqual(new Date('2023-12-01'));
      expect(saved.purpose).toBe('hard pull');
    });

    it('should support both hard and soft inquiry types', async () => {
      // Hard inquiry
      const hardInquiry = inquiryRepo.create({
        creditor: 'Test Bank',
        type: InquiryType.HARD,
        date: new Date('2023-11-01'),
        purpose: 'credit application',
        consumerSsn: testConsumer.ssn
      });

      const savedHard = await inquiryRepo.save(hardInquiry);
      expect(savedHard.type).toBe(InquiryType.HARD);

      // Soft inquiry
      const softInquiry = inquiryRepo.create({
        creditor: 'Credit Monitor Co',
        type: InquiryType.SOFT,
        date: new Date('2023-11-15'),
        purpose: 'account review',
        consumerSsn: testConsumer.ssn
      });

      const savedSoft = await inquiryRepo.save(softInquiry);
      expect(savedSoft.type).toBe(InquiryType.SOFT);
    });

    it('should allow inquiry without purpose field', async () => {
      const inquiry = inquiryRepo.create({
        creditor: 'Another Bank',
        type: InquiryType.HARD,
        date: new Date('2023-10-01'),
        consumerSsn: testConsumer.ssn
      });

      const saved = await inquiryRepo.save(inquiry);
      expect(saved.purpose).toBeUndefined();
    });
  });

  describe('Inquiry Recording', () => {
    it('should record hard pull inquiries from FakeBank', async () => {
      // REQ-006: Hard pulls must record an inquiry entry
      const inquiry = inquiryRepo.create({
        creditor: 'FakeBank',
        type: InquiryType.HARD,
        date: new Date(),
        purpose: 'hard pull',
        consumerSsn: testConsumer.ssn
      });

      const saved = await inquiryRepo.save(inquiry);
      expect(saved.creditor).toBe('FakeBank');
      expect(saved.type).toBe(InquiryType.HARD);
      expect(saved.purpose).toBe('hard pull');
    });

    it('should support multiple inquiries per consumer', async () => {
      // Create multiple inquiries
      const inquiries = [
        {
          creditor: 'Bank A',
          type: InquiryType.HARD,
          date: new Date('2023-01-01'),
          purpose: 'auto loan',
          consumerSsn: testConsumer.ssn
        },
        {
          creditor: 'Bank B',
          type: InquiryType.HARD,
          date: new Date('2023-02-01'),
          purpose: 'credit card',
          consumerSsn: testConsumer.ssn
        },
        {
          creditor: 'Credit Bureau',
          type: InquiryType.SOFT,
          date: new Date('2023-03-01'),
          purpose: 'periodic review',
          consumerSsn: testConsumer.ssn
        }
      ];

      for (const inq of inquiries) {
        await inquiryRepo.save(inquiryRepo.create(inq));
      }

      const allInquiries = await inquiryRepo.find({
        where: { consumerSsn: testConsumer.ssn }
      });

      expect(allInquiries).toHaveLength(3);
      expect(allInquiries.filter(i => i.type === InquiryType.HARD)).toHaveLength(2);
      expect(allInquiries.filter(i => i.type === InquiryType.SOFT)).toHaveLength(1);
    });

    it('should maintain chronological order of inquiries', async () => {
      const dates = [
        new Date('2023-01-15'),
        new Date('2023-03-20'),
        new Date('2023-02-10')
      ];

      for (const date of dates) {
        await inquiryRepo.save(inquiryRepo.create({
          creditor: `Bank ${date.getMonth()}`,
          type: InquiryType.HARD,
          date: date,
          consumerSsn: testConsumer.ssn
        }));
      }

      const inquiries = await inquiryRepo.find({
        where: { consumerSsn: testConsumer.ssn },
        order: { date: 'DESC' }
      });

      expect(inquiries[0].date.getTime()).toBeGreaterThan(inquiries[1].date.getTime());
      expect(inquiries[1].date.getTime()).toBeGreaterThan(inquiries[2].date.getTime());
    });
  });

  describe('Relationships', () => {
    it('should maintain many-to-one relationship with consumer', async () => {
      const inquiry = inquiryRepo.create({
        creditor: 'Test Creditor',
        type: InquiryType.HARD,
        date: new Date('2023-06-01'),
        purpose: 'mortgage application',
        consumerSsn: testConsumer.ssn
      });

      await inquiryRepo.save(inquiry);

      const loaded = await inquiryRepo.findOne({
        where: { id: inquiry.id },
        relations: ['consumer']
      });

      expect(loaded?.consumer.ssn).toBe(testConsumer.ssn);
      expect(loaded?.consumer.firstName).toBe('Test');
    });
  });

  describe('Data Integrity', () => {
    it('should track timestamps', async () => {
      const inquiry = inquiryRepo.create({
        creditor: 'Timestamp Bank',
        type: InquiryType.SOFT,
        date: new Date(),
        consumerSsn: testConsumer.ssn
      });

      const saved = await inquiryRepo.save(inquiry);
      expect(saved.createdAt).toBeInstanceOf(Date);
      expect(saved.updatedAt).toBeInstanceOf(Date);
    });

    it('should require consumer association', async () => {
      const inquiry = inquiryRepo.create({
        creditor: 'No Consumer Bank',
        type: InquiryType.HARD,
        date: new Date(),
        consumerSsn: 'non-existent-ssn'
      });

      await expect(inquiryRepo.save(inquiry)).rejects.toThrow();
    });

    it('should store inquiry date separately from created timestamp', async () => {
      const inquiryDate = new Date('2023-01-01');
      const inquiry = inquiryRepo.create({
        creditor: 'Date Test Bank',
        type: InquiryType.HARD,
        date: inquiryDate,
        consumerSsn: testConsumer.ssn
      });

      const saved = await inquiryRepo.save(inquiry);
      expect(saved.date).toEqual(inquiryDate);
      expect(saved.createdAt.getTime()).toBeGreaterThan(inquiryDate.getTime());
    });
  });

  describe('Business Rules', () => {
    it('should differentiate between hard and soft inquiries', async () => {
      // Hard inquiries affect credit score
      const hardInquiry = inquiryRepo.create({
        creditor: 'Loan Company',
        type: InquiryType.HARD,
        date: new Date(),
        purpose: 'personal loan application',
        consumerSsn: testConsumer.ssn
      });

      // Soft inquiries don't affect credit score
      const softInquiry = inquiryRepo.create({
        creditor: 'Insurance Company',
        type: InquiryType.SOFT,
        date: new Date(),
        purpose: 'insurance quote',
        consumerSsn: testConsumer.ssn
      });

      const savedHard = await inquiryRepo.save(hardInquiry);
      const savedSoft = await inquiryRepo.save(softInquiry);

      expect(savedHard.type).toBe(InquiryType.HARD);
      expect(savedSoft.type).toBe(InquiryType.SOFT);
    });
  });
});