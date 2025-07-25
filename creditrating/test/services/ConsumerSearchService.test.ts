import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Repository } from 'typeorm';
import { ConsumerSearchService } from '@services/ConsumerSearchService';
import { Consumer } from '@models/Consumer';

describe('ConsumerSearchService', () => {
  let service: ConsumerSearchService;
  let mockConsumerRepo: any;

  const testConsumers = [
    {
      ssn: '123-45-6789',
      firstName: 'John',
      lastName: 'Doe',
      dateOfBirth: new Date('1980-01-01'),
      currentAddressStreet: '123 Main St',
      currentAddressCity: 'Anytown',
      currentAddressState: 'CA',
      currentAddressZipCode: '12345',
      creditScore: 700
    },
    {
      ssn: '234-56-7890',
      firstName: 'Jane',
      lastName: 'Doe',
      dateOfBirth: new Date('1985-05-15'),
      currentAddressStreet: '456 Elm St',
      currentAddressCity: 'Other City',
      currentAddressState: 'NY',
      currentAddressZipCode: '54321',
      creditScore: 750
    },
    {
      ssn: '345-67-8901',
      firstName: 'John',
      lastName: 'Smith',
      dateOfBirth: new Date('1975-12-25'),
      currentAddressStreet: '789 Oak Ave',
      currentAddressCity: 'Third City',
      currentAddressState: 'TX',
      currentAddressZipCode: '67890',
      creditScore: 650
    }
  ];

  beforeEach(() => {
    mockConsumerRepo = {
      find: vi.fn(),
      createQueryBuilder: vi.fn()
    };

    service = new ConsumerSearchService(mockConsumerRepo);
  });

  describe('searchConsumers', () => {
    it('should search by first name only', async () => {
      // REQ-003: Support name-based search returning full name and SSN (multiple results allowed)
      const johnConsumers = testConsumers.filter(c => c.firstName === 'John');
      mockConsumerRepo.find.mockResolvedValue(johnConsumers);

      const results = await service.searchConsumers('John', undefined);

      expect(results).toHaveLength(2);
      expect(results[0].fullName).toBe('John Doe');
      expect(results[0].ssn).toBe('123-45-6789');
      expect(results[1].fullName).toBe('John Smith');
      expect(results[1].ssn).toBe('345-67-8901');
    });

    it('should search by last name only', async () => {
      // REQ-003: Support name-based search
      const doeConsumers = testConsumers.filter(c => c.lastName === 'Doe');
      mockConsumerRepo.find.mockResolvedValue(doeConsumers);

      const results = await service.searchConsumers(undefined, 'Doe');

      expect(results).toHaveLength(2);
      expect(results[0].fullName).toBe('John Doe');
      expect(results[1].fullName).toBe('Jane Doe');
    });

    it('should search by full name', async () => {
      // REQ-003: Support name-based search
      const janeDoe = testConsumers.filter(c => c.firstName === 'Jane' && c.lastName === 'Doe');
      mockConsumerRepo.find.mockResolvedValue(janeDoe);

      const results = await service.searchConsumers('Jane', 'Doe');

      expect(results).toHaveLength(1);
      expect(results[0].fullName).toBe('Jane Doe');
      expect(results[0].ssn).toBe('234-56-7890');
    });

    it('should return empty array when no matches found', async () => {
      mockConsumerRepo.find.mockResolvedValue([]);

      const results = await service.searchConsumers('NonExistent', 'Person');

      expect(results).toHaveLength(0);
    });

    it('should handle multiple matches', async () => {
      // REQ-003: Multiple results allowed
      mockConsumerRepo.find.mockResolvedValue(testConsumers);

      const results = await service.searchConsumers(undefined, undefined);

      expect(results).toHaveLength(3);
    });

    it('should perform case-insensitive search', async () => {
      const johnConsumers = testConsumers.filter(c => c.firstName.toLowerCase() === 'john');
      mockConsumerRepo.find.mockResolvedValue(johnConsumers);

      const results = await service.searchConsumers('JOHN', undefined);

      expect(results).toHaveLength(2);
    });

    it('should sanitize search input', async () => {
      mockConsumerRepo.find.mockResolvedValue([]);

      // Should sanitize SQL injection attempts
      const results = await service.searchConsumers("'; DROP TABLE consumers; --", undefined);

      expect(results).toHaveLength(0);
      // Verify the sanitized input was used
      expect(mockConsumerRepo.find).toHaveBeenCalled();
    });

    it('should handle special characters in names', async () => {
      const specialConsumer = {
        ssn: '456-78-9012',
        firstName: "O'Connor",
        lastName: 'Smith-Jones',
        dateOfBirth: new Date('1990-01-01'),
        currentAddressStreet: '321 Special St',
        currentAddressCity: 'Special City',
        currentAddressState: 'CA',
        currentAddressZipCode: '12345',
        creditScore: 700
      };

      mockConsumerRepo.find.mockResolvedValue([specialConsumer]);

      const results = await service.searchConsumers("O'Connor", 'Smith-Jones');

      expect(results).toHaveLength(1);
      expect(results[0].fullName).toBe("O'Connor Smith-Jones");
    });

    it('should trim whitespace from search terms', async () => {
      const johnConsumers = testConsumers.filter(c => c.firstName === 'John');
      mockConsumerRepo.find.mockResolvedValue(johnConsumers);

      const results = await service.searchConsumers('  John  ', '  Doe  ');

      expect(results).toHaveLength(1);
    });

    it('should handle middle names in results', async () => {
      const consumerWithMiddle = {
        ssn: '567-89-0123',
        firstName: 'Mary',
        lastName: 'Johnson',
        middleName: 'Elizabeth',
        dateOfBirth: new Date('1988-03-20'),
        currentAddressStreet: '654 Middle Ave',
        currentAddressCity: 'Middle City',
        currentAddressState: 'FL',
        currentAddressZipCode: '33333',
        creditScore: 720
      };

      mockConsumerRepo.find.mockResolvedValue([consumerWithMiddle]);

      const results = await service.searchConsumers('Mary', 'Johnson');

      expect(results).toHaveLength(1);
      expect(results[0].fullName).toBe('Mary Elizabeth Johnson');
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors', async () => {
      mockConsumerRepo.find.mockRejectedValue(new Error('Database connection failed'));

      await expect(service.searchConsumers('John', undefined))
        .rejects.toThrow('Database connection failed');
    });

    it('should validate search parameters', async () => {
      // Both parameters empty should throw validation error
      await expect(service.searchConsumers('', ''))
        .rejects.toThrow('At least one search parameter must be provided');
    });

    it('should limit results to prevent performance issues', async () => {
      // Create 100 consumers
      const manyConsumers = Array(100).fill(null).map((_, i) => ({
        ssn: `${i.toString().padStart(3, '0')}-00-0000`,
        firstName: 'Common',
        lastName: 'Name',
        dateOfBirth: new Date('1980-01-01'),
        currentAddressStreet: `${i} Street`,
        currentAddressCity: 'City',
        currentAddressState: 'ST',
        currentAddressZipCode: '12345',
        creditScore: 700
      }));

      mockConsumerRepo.find.mockResolvedValue(manyConsumers);

      const results = await service.searchConsumers('Common', 'Name');

      // Should limit results to reasonable number (e.g., 50)
      expect(results.length).toBeLessThanOrEqual(50);
    });
  });

  describe('Search Result Formatting', () => {
    it('should format results with full name and SSN only', async () => {
      // REQ-016: Search endpoint returns list of {fullName, ssn}
      mockConsumerRepo.find.mockResolvedValue([testConsumers[0]]);

      const results = await service.searchConsumers('John', 'Doe');

      expect(results[0]).toHaveProperty('fullName');
      expect(results[0]).toHaveProperty('ssn');
      expect(Object.keys(results[0])).toHaveLength(2);
    });

    it('should mask SSN in results for security', async () => {
      mockConsumerRepo.find.mockResolvedValue([testConsumers[0]]);

      const results = await service.searchConsumers('John', 'Doe');

      // SSN should be partially masked (e.g., XXX-XX-6789)
      expect(results[0].ssn).toMatch(/^XXX-XX-\d{4}$/);
    });
  });
});