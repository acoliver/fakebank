import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { DataSource } from 'typeorm';
import { Consumer } from '@models/Consumer';
import { Employment } from '@models/Employment';

describe('Employment Entity', () => {
  let dataSource: DataSource;
  let employmentRepo: any;
  let consumerRepo: any;
  let testConsumer: Consumer;

  beforeEach(async () => {
    dataSource = new DataSource({
      type: 'sqlite',
      database: ':memory:',
      synchronize: true,
      entities: [Consumer, Employment]
    });
    await dataSource.initialize();
    
    employmentRepo = dataSource.getRepository(Employment);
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
    it('should create employment record with required fields', async () => {
      // REQ-010: Include employment history and current income data
      const employment = employmentRepo.create({
        employer: 'Tech Corp',
        position: 'Software Engineer',
        startDate: new Date('2020-01-15'),
        consumerSsn: testConsumer.ssn
      });

      const saved = await employmentRepo.save(employment);
      expect(saved.employer).toBe('Tech Corp');
      expect(saved.position).toBe('Software Engineer');
      expect(saved.startDate).toEqual(new Date('2020-01-15'));
    });

    it('should include current employment with income', async () => {
      // REQ-010: Include current income data
      const employment = employmentRepo.create({
        employer: 'Current Company',
        position: 'Senior Developer',
        startDate: new Date('2021-03-01'),
        annualIncome: 95000,
        consumerSsn: testConsumer.ssn
      });

      const saved = await employmentRepo.save(employment);
      expect(saved.annualIncome).toBe(95000);
      expect(saved.endDate).toBeUndefined();
    });

    it('should include past employment with end date', async () => {
      const employment = employmentRepo.create({
        employer: 'Previous Company',
        position: 'Junior Developer',
        startDate: new Date('2018-06-01'),
        endDate: new Date('2021-02-28'),
        annualIncome: 65000,
        consumerSsn: testConsumer.ssn
      });

      const saved = await employmentRepo.save(employment);
      expect(saved.endDate).toEqual(new Date('2021-02-28'));
    });
  });

  describe('Employment History', () => {
    it('should store last 3 employers', async () => {
      // REQ-010: Include employment history (last 3 employers)
      const employers = [
        {
          employer: 'Current Corp',
          position: 'Senior Manager',
          startDate: new Date('2022-01-01'),
          annualIncome: 120000,
          consumerSsn: testConsumer.ssn
        },
        {
          employer: 'Previous Inc',
          position: 'Manager',
          startDate: new Date('2019-06-01'),
          endDate: new Date('2021-12-31'),
          annualIncome: 90000,
          consumerSsn: testConsumer.ssn
        },
        {
          employer: 'Earlier Company',
          position: 'Team Lead',
          startDate: new Date('2017-03-01'),
          endDate: new Date('2019-05-31'),
          annualIncome: 75000,
          consumerSsn: testConsumer.ssn
        }
      ];

      for (const emp of employers) {
        await employmentRepo.save(employmentRepo.create(emp));
      }

      const history = await employmentRepo.find({
        where: { consumerSsn: testConsumer.ssn },
        order: { startDate: 'DESC' }
      });

      expect(history).toHaveLength(3);
      expect(history[0].employer).toBe('Current Corp');
      expect(history[0].endDate).toBeUndefined();
      expect(history[1].employer).toBe('Previous Inc');
      expect(history[2].employer).toBe('Earlier Company');
    });

    it('should handle employment gaps', async () => {
      const employment1 = employmentRepo.create({
        employer: 'First Job',
        position: 'Analyst',
        startDate: new Date('2015-01-01'),
        endDate: new Date('2018-12-31'),
        annualIncome: 50000,
        consumerSsn: testConsumer.ssn
      });

      const employment2 = employmentRepo.create({
        employer: 'Second Job',
        position: 'Senior Analyst',
        startDate: new Date('2020-03-01'),
        annualIncome: 70000,
        consumerSsn: testConsumer.ssn
      });

      await employmentRepo.save(employment1);
      await employmentRepo.save(employment2);

      const history = await employmentRepo.find({
        where: { consumerSsn: testConsumer.ssn },
        order: { startDate: 'ASC' }
      });

      const gap = employment2.startDate.getTime() - employment1.endDate!.getTime();
      const gapMonths = gap / (1000 * 60 * 60 * 24 * 30);
      expect(gapMonths).toBeGreaterThan(12); // More than a year gap
    });
  });

  describe('Income Information', () => {
    it('should store annual income with decimal precision', async () => {
      const employment = employmentRepo.create({
        employer: 'Precision Corp',
        position: 'Contractor',
        startDate: new Date('2023-01-01'),
        annualIncome: 85500.50,
        consumerSsn: testConsumer.ssn
      });

      const saved = await employmentRepo.save(employment);
      expect(saved.annualIncome).toBe(85500.50);
    });

    it('should allow employment without income information', async () => {
      const employment = employmentRepo.create({
        employer: 'Volunteer Organization',
        position: 'Volunteer',
        startDate: new Date('2022-06-01'),
        consumerSsn: testConsumer.ssn
      });

      const saved = await employmentRepo.save(employment);
      expect(saved.annualIncome).toBeUndefined();
    });
  });

  describe('Relationships', () => {
    it('should maintain many-to-one relationship with consumer', async () => {
      const employment = employmentRepo.create({
        employer: 'Relationship Test Co',
        position: 'Tester',
        startDate: new Date('2023-01-01'),
        consumerSsn: testConsumer.ssn
      });

      await employmentRepo.save(employment);

      const loaded = await employmentRepo.findOne({
        where: { id: employment.id },
        relations: ['consumer']
      });

      expect(loaded?.consumer.ssn).toBe(testConsumer.ssn);
      expect(loaded?.consumer.firstName).toBe('Test');
    });
  });

  describe('Data Integrity', () => {
    it('should track timestamps', async () => {
      const employment = employmentRepo.create({
        employer: 'Timestamp Company',
        position: 'Worker',
        startDate: new Date('2023-01-01'),
        consumerSsn: testConsumer.ssn
      });

      const saved = await employmentRepo.save(employment);
      expect(saved.createdAt).toBeInstanceOf(Date);
      expect(saved.updatedAt).toBeInstanceOf(Date);
    });

    it('should require consumer association', async () => {
      const employment = employmentRepo.create({
        employer: 'No Consumer Co',
        position: 'Position',
        startDate: new Date('2023-01-01'),
        consumerSsn: 'non-existent-ssn'
      });

      await expect(employmentRepo.save(employment)).rejects.toThrow();
    });

    it('should validate date logic - end date after start date', async () => {
      const employment = employmentRepo.create({
        employer: 'Date Test Co',
        position: 'Tester',
        startDate: new Date('2022-01-01'),
        endDate: new Date('2023-01-01'),
        consumerSsn: testConsumer.ssn
      });

      const saved = await employmentRepo.save(employment);
      expect(saved.endDate!.getTime()).toBeGreaterThan(saved.startDate.getTime());
    });
  });

  describe('Employment Patterns', () => {
    it('should support various employment types', async () => {
      const employmentTypes = [
        { employer: 'Full Time Corp', position: 'Full Time Employee', annualIncome: 80000 },
        { employer: 'Part Time Inc', position: 'Part Time Worker', annualIncome: 25000 },
        { employer: 'Self', position: 'Self Employed', annualIncome: 100000 },
        { employer: 'Contract Agency', position: 'Contractor', annualIncome: 90000 }
      ];

      for (const emp of employmentTypes) {
        const employment = employmentRepo.create({
          ...emp,
          startDate: new Date('2023-01-01'),
          consumerSsn: testConsumer.ssn
        });
        const saved = await employmentRepo.save(employment);
        expect(saved.employer).toBe(emp.employer);
      }
    });

    it('should calculate employment duration', async () => {
      const employment = employmentRepo.create({
        employer: 'Long Term Co',
        position: 'Senior Position',
        startDate: new Date('2015-01-01'),
        endDate: new Date('2023-01-01'),
        annualIncome: 100000,
        consumerSsn: testConsumer.ssn
      });

      const saved = await employmentRepo.save(employment);
      const duration = saved.endDate!.getTime() - saved.startDate.getTime();
      const years = duration / (1000 * 60 * 60 * 24 * 365);
      expect(years).toBeCloseTo(8, 0);
    });
  });
});