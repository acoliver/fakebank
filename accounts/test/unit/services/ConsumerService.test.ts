import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ConsumerService } from '@services/ConsumerService';
import { ServiceUnavailableError } from '@utils/errors';
import { server } from '../../utils/mockServices';
import { http, HttpResponse } from 'msw';
import { mockConsumers } from '../../fixtures/consumers';

describe('ConsumerService', () => {
  let consumerService: ConsumerService;

  beforeEach(() => {
    server.listen();
    consumerService = new ConsumerService();
  });

  afterEach(() => {
    server.resetHandlers();
    server.close();
  });

  describe('getConsumerById', () => {
    it('should fetch consumer by ID - REQ-007', async () => {
      const consumerId = 'C-123-456-789';
      const result = await consumerService.getConsumerById(consumerId);

      expect(result).toBeDefined();
      expect(result.id).toBe(consumerId);
      expect(result.firstName).toBe('John');
      expect(result.lastName).toBe('Doe');
      expect(result.email).toBe('john.doe@example.com');
    });

    it('should throw error when consumer not found', async () => {
      server.use(
        http.get('http://localhost:3000/api/v1/consumers/:consumerId', () => {
          return HttpResponse.json({ error: 'Consumer not found' }, { status: 404 });
        })
      );

      await expect(
        consumerService.getConsumerById('C-999-999-999')
      ).rejects.toThrow('Consumer not found');
    });

    it('should handle service unavailable - REQ-021', async () => {
      server.use(
        http.get('http://localhost:3000/api/v1/consumers/:consumerId', () => {
          return new HttpResponse(null, { status: 503 });
        })
      );

      await expect(
        consumerService.getConsumerById('C-123-456-789')
      ).rejects.toThrow(ServiceUnavailableError);
    });
  });

  describe('searchConsumersByName', () => {
    it('should search consumers by name - REQ-010', async () => {
      const results = await consumerService.searchConsumersByName('John');

      expect(results).toBeDefined();
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].firstName).toBe('John');
    });

    it('should return empty array when no matches found', async () => {
      const results = await consumerService.searchConsumersByName('NonExistent');

      expect(results).toEqual([]);
    });

    it('should handle search with partial name match', async () => {
      const results = await consumerService.searchConsumersByName('Smi');

      expect(results.length).toBe(1);
      expect(results[0].lastName).toBe('Smith');
    });
  });

  describe('verifyConsumerExists', () => {
    it('should return true for existing consumer', async () => {
      const exists = await consumerService.verifyConsumerExists('C-123-456-789');
      expect(exists).toBe(true);
    });

    it('should return false for non-existent consumer', async () => {
      server.use(
        http.get('http://localhost:3000/api/v1/consumers/:consumerId', () => {
          return new HttpResponse(null, { status: 404 });
        })
      );

      const exists = await consumerService.verifyConsumerExists('C-999-999-999');
      expect(exists).toBe(false);
    });
  });

  describe('checkServiceHealth', () => {
    it('should return true when service is healthy', async () => {
      const isHealthy = await consumerService.checkServiceHealth();
      expect(isHealthy).toBe(true);
    });

    it('should return false when service is unhealthy', async () => {
      server.use(
        http.get('http://localhost:3001/api/v1/health', () => {
          return new HttpResponse(null, { status: 503 });
        })
      );

      const isHealthy = await consumerService.checkServiceHealth();
      expect(isHealthy).toBe(false);
    });

    it('should handle network errors', async () => {
      server.use(
        http.get('http://localhost:3001/api/v1/health', () => {
          return HttpResponse.error();
        })
      );

      const isHealthy = await consumerService.checkServiceHealth();
      expect(isHealthy).toBe(false);
    });
  });

  describe('initialize', () => {
    it('should initialize successfully when service is healthy - REQ-021', async () => {
      await expect(consumerService.initialize()).resolves.not.toThrow();
    });

    it('should throw ServiceUnavailableError when service is unhealthy - REQ-021', async () => {
      server.use(
        http.get('http://localhost:3001/api/v1/health', () => {
          return new HttpResponse(null, { status: 503 });
        })
      );

      await expect(consumerService.initialize()).rejects.toThrow(ServiceUnavailableError);
    });
  });
});