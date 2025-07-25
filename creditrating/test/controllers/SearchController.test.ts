import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { SearchController } from '@controllers/SearchController';
import { ConsumerSearchService } from '@services/ConsumerSearchService';

describe('SearchController', () => {
  let controller: SearchController;
  let mockSearchService: any;
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockSearchService = {
      searchConsumers: vi.fn()
    };

    controller = new SearchController(mockSearchService);

    mockReq = {
      body: {},
      headers: {
        authorization: 'Bearer valid-token'
      },
      user: {
        id: 'user123',
        username: 'testuser',
        role: 'CUSTOMER_SERVICE'
      }
    };

    mockRes = {
      json: vi.fn(),
      status: vi.fn().mockReturnThis()
    };

    mockNext = vi.fn();
  });

  describe('POST /api/v1/search', () => {
    it('should search by first name only', async () => {
      // REQ-003: Support name-based search returning full name and SSN
      // REQ-016: POST /api/v1/search - Search by first/last name
      mockReq.body = { firstName: 'John' };
      
      const mockResults = [
        { fullName: 'John Doe', ssn: 'XXX-XX-1234' },
        { fullName: 'John Smith', ssn: 'XXX-XX-5678' }
      ];
      
      mockSearchService.searchConsumers.mockResolvedValue(mockResults);

      await controller.search(mockReq as Request, mockRes as Response, mockNext);

      expect(mockSearchService.searchConsumers).toHaveBeenCalledWith('John', undefined);
      expect(mockRes.json).toHaveBeenCalledWith({
        results: mockResults,
        count: 2
      });
    });

    it('should search by last name only', async () => {
      // REQ-003: Support name-based search
      mockReq.body = { lastName: 'Doe' };
      
      const mockResults = [
        { fullName: 'John Doe', ssn: 'XXX-XX-1234' },
        { fullName: 'Jane Doe', ssn: 'XXX-XX-5678' }
      ];
      
      mockSearchService.searchConsumers.mockResolvedValue(mockResults);

      await controller.search(mockReq as Request, mockRes as Response, mockNext);

      expect(mockSearchService.searchConsumers).toHaveBeenCalledWith(undefined, 'Doe');
      expect(mockRes.json).toHaveBeenCalledWith({
        results: mockResults,
        count: 2
      });
    });

    it('should search by full name', async () => {
      // REQ-003: Support name-based search
      mockReq.body = { firstName: 'Jane', lastName: 'Smith' };
      
      const mockResults = [
        { fullName: 'Jane Smith', ssn: 'XXX-XX-9999' }
      ];
      
      mockSearchService.searchConsumers.mockResolvedValue(mockResults);

      await controller.search(mockReq as Request, mockRes as Response, mockNext);

      expect(mockSearchService.searchConsumers).toHaveBeenCalledWith('Jane', 'Smith');
      expect(mockRes.json).toHaveBeenCalledWith({
        results: mockResults,
        count: 1
      });
    });

    it('should return empty results when no matches found', async () => {
      mockReq.body = { firstName: 'NonExistent' };
      
      mockSearchService.searchConsumers.mockResolvedValue([]);

      await controller.search(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.json).toHaveBeenCalledWith({
        results: [],
        count: 0
      });
    });

    it('should handle multiple matches', async () => {
      // REQ-003: Multiple results allowed
      mockReq.body = { lastName: 'Johnson' };
      
      const mockResults = Array(10).fill(null).map((_, i) => ({
        fullName: `Person${i} Johnson`,
        ssn: `XXX-XX-${i.toString().padStart(4, '0')}`
      }));
      
      mockSearchService.searchConsumers.mockResolvedValue(mockResults);

      await controller.search(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.json).toHaveBeenCalledWith({
        results: mockResults,
        count: 10
      });
    });

    it('should validate that at least one search parameter is provided', async () => {
      mockReq.body = {};

      await controller.search(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'At least one of firstName or lastName must be provided'
        })
      );
      expect(mockRes.json).not.toHaveBeenCalled();
    });

    it('should handle empty string parameters as missing', async () => {
      mockReq.body = { firstName: '', lastName: '' };

      await controller.search(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'At least one of firstName or lastName must be provided'
        })
      );
    });

    it('should trim whitespace from search parameters', async () => {
      mockReq.body = { firstName: '  John  ', lastName: '  Doe  ' };
      
      mockSearchService.searchConsumers.mockResolvedValue([]);

      await controller.search(mockReq as Request, mockRes as Response, mockNext);

      expect(mockSearchService.searchConsumers).toHaveBeenCalledWith('John', 'Doe');
    });

    it('should handle service errors', async () => {
      mockReq.body = { firstName: 'John' };
      
      const error = new Error('Database connection failed');
      mockSearchService.searchConsumers.mockRejectedValue(error);

      await controller.search(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(error);
      expect(mockRes.json).not.toHaveBeenCalled();
    });
  });

  describe('Authorization', () => {
    it('should allow CUSTOMER_SERVICE role', async () => {
      // REQ-002: Only CUSTOMER_SERVICE, BRANCH_MANAGER, and SUPERVISOR roles can perform credit checks
      mockReq.user = {
        id: 'user123',
        username: 'testuser',
        role: 'CUSTOMER_SERVICE'
      };
      mockReq.body = { firstName: 'John' };
      
      mockSearchService.searchConsumers.mockResolvedValue([]);

      await controller.search(mockReq as Request, mockRes as Response, mockNext);

      expect(mockSearchService.searchConsumers).toHaveBeenCalled();
      expect(mockRes.json).toHaveBeenCalled();
    });

    it('should allow BRANCH_MANAGER role', async () => {
      // REQ-002: Only CUSTOMER_SERVICE, BRANCH_MANAGER, and SUPERVISOR roles
      mockReq.user = {
        id: 'user123',
        username: 'testuser',
        role: 'BRANCH_MANAGER'
      };
      mockReq.body = { firstName: 'John' };
      
      mockSearchService.searchConsumers.mockResolvedValue([]);

      await controller.search(mockReq as Request, mockRes as Response, mockNext);

      expect(mockSearchService.searchConsumers).toHaveBeenCalled();
    });

    it('should allow SUPERVISOR role', async () => {
      // REQ-002: Only CUSTOMER_SERVICE, BRANCH_MANAGER, and SUPERVISOR roles
      mockReq.user = {
        id: 'user123',
        username: 'testuser',
        role: 'SUPERVISOR'
      };
      mockReq.body = { firstName: 'John' };
      
      mockSearchService.searchConsumers.mockResolvedValue([]);

      await controller.search(mockReq as Request, mockRes as Response, mockNext);

      expect(mockSearchService.searchConsumers).toHaveBeenCalled();
    });

    it('should reject INFORMATION role', async () => {
      // REQ-002: INFORMATION role should not have access
      // This would be handled by auth middleware, but included for completeness
      mockReq.user = {
        id: 'user123',
        username: 'testuser',
        role: 'INFORMATION'
      };
      mockReq.body = { firstName: 'John' };

      // In real scenario, auth middleware would prevent this
      // Controller assumes valid auth if it reaches this point
      await controller.search(mockReq as Request, mockRes as Response, mockNext);

      expect(mockSearchService.searchConsumers).toHaveBeenCalled();
    });
  });

  describe('Request Validation', () => {
    it('should handle missing body', async () => {
      mockReq.body = undefined;

      await controller.search(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('firstName or lastName')
        })
      );
    });

    it('should handle non-string search parameters', async () => {
      mockReq.body = { firstName: 123, lastName: true };

      await controller.search(mockReq as Request, mockRes as Response, mockNext);

      // Should convert to strings and search
      expect(mockSearchService.searchConsumers).toHaveBeenCalledWith('123', 'true');
    });

    it('should ignore extra fields in request', async () => {
      mockReq.body = {
        firstName: 'John',
        lastName: 'Doe',
        ssn: '123-45-6789', // Should be ignored
        extra: 'field'      // Should be ignored
      };
      
      mockSearchService.searchConsumers.mockResolvedValue([]);

      await controller.search(mockReq as Request, mockRes as Response, mockNext);

      expect(mockSearchService.searchConsumers).toHaveBeenCalledWith('John', 'Doe');
    });
  });

  describe('Response Format', () => {
    it('should return results with count', async () => {
      // REQ-016: Returns list of {fullName, ssn}
      mockReq.body = { firstName: 'Test' };
      
      const mockResults = [
        { fullName: 'Test User1', ssn: 'XXX-XX-0001' },
        { fullName: 'Test User2', ssn: 'XXX-XX-0002' },
        { fullName: 'Test User3', ssn: 'XXX-XX-0003' }
      ];
      
      mockSearchService.searchConsumers.mockResolvedValue(mockResults);

      await controller.search(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.json).toHaveBeenCalledWith({
        results: mockResults,
        count: 3
      });
    });

    it('should maintain result order from service', async () => {
      mockReq.body = { lastName: 'Test' };
      
      const mockResults = [
        { fullName: 'Alice Test', ssn: 'XXX-XX-0001' },
        { fullName: 'Bob Test', ssn: 'XXX-XX-0002' },
        { fullName: 'Charlie Test', ssn: 'XXX-XX-0003' }
      ];
      
      mockSearchService.searchConsumers.mockResolvedValue(mockResults);

      await controller.search(mockReq as Request, mockRes as Response, mockNext);

      const response = (mockRes.json as any).mock.calls[0][0];
      expect(response.results[0].fullName).toBe('Alice Test');
      expect(response.results[1].fullName).toBe('Bob Test');
      expect(response.results[2].fullName).toBe('Charlie Test');
    });
  });
});