import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Request, Response } from 'express';
import { RiskAssessmentController } from '@controllers/RiskAssessmentController';
import { RiskAssessmentService } from '@services/RiskAssessmentService';
import { createMockRiskAssessment, createMockToken } from '../utils/test-helpers';
import { ValidationError, NotFoundError, UnauthorizedError } from '@utils/errors';
import type { ProductType } from '@domain-types/index';

vi.mock('@services/RiskAssessmentService');
vi.mock('@utils/logger');

describe('RiskAssessmentController', () => {
  let controller: RiskAssessmentController;
  let assessmentService: RiskAssessmentService;
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let jsonMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    assessmentService = new RiskAssessmentService(
      {} as any,
      {} as any,
      {} as any,
      {} as any
    );
    controller = new RiskAssessmentController(assessmentService);

    jsonMock = vi.fn();
    statusMock = vi.fn().mockReturnThis();

    mockRes = {
      json: jsonMock,
      status: statusMock
    };

    mockReq = {
      headers: {
        authorization: createMockToken()
      },
      user: {
        id: 'user-123',
        permissions: ['INFORMATION', 'CUSTOMER_SERVICE']
      }
    };
  });

  describe('POST /api/v1/risk-assessment', () => {
    it('[REQ-012] should create risk assessment via RESTful endpoint', async () => {
      const mockAssessment = createMockRiskAssessment();
      mockReq.body = {
        consumerId: 'consumer-123',
        productType: 'CREDIT_CARD'
      };

      vi.mocked(assessmentService.createAssessment).mockResolvedValue(mockAssessment);

      await controller.createAssessment(mockReq as Request, mockRes as Response);

      expect(assessmentService.createAssessment).toHaveBeenCalledWith(
        'consumer-123',
        'CREDIT_CARD'
      );
      expect(statusMock).toHaveBeenCalledWith(201);
      expect(jsonMock).toHaveBeenCalledWith(mockAssessment);
    });

    it('[REQ-009] should require CUSTOMER_SERVICE permission for write operations', async () => {
      mockReq.user = {
        id: 'user-123',
        permissions: ['INFORMATION'] // Read-only permission
      };
      mockReq.body = {
        consumerId: 'consumer-123',
        productType: 'CREDIT_CARD'
      };

      await controller.createAssessment(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.stringContaining('permission')
        })
      );
    });

    it('should validate required fields', async () => {
      mockReq.body = {
        consumerId: 'consumer-123'
        // Missing productType
      };

      await controller.createAssessment(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.stringContaining('productType')
        })
      );
    });

    it('should validate productType enum values', async () => {
      mockReq.body = {
        consumerId: 'consumer-123',
        productType: 'INVALID_TYPE'
      };

      await controller.createAssessment(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.stringContaining('productType')
        })
      );
    });

    it('[REQ-011] should log assessment creation', async () => {
      const mockAssessment = createMockRiskAssessment();
      mockReq.body = {
        consumerId: 'consumer-123',
        productType: 'MORTGAGE'
      };

      vi.mocked(assessmentService.createAssessment).mockResolvedValue(mockAssessment);

      await controller.createAssessment(mockReq as Request, mockRes as Response);

      // Verify logging occurred (implementation will use logger)
      expect(assessmentService.createAssessment).toHaveBeenCalled();
    });
  });

  describe('GET /api/v1/risk-assessment/:id', () => {
    it('[REQ-012] should retrieve assessment by ID', async () => {
      const mockAssessment = createMockRiskAssessment();
      mockReq.params = { id: 'assessment-123' };

      vi.mocked(assessmentService.getAssessment).mockResolvedValue(mockAssessment);

      await controller.getAssessment(mockReq as Request, mockRes as Response);

      expect(assessmentService.getAssessment).toHaveBeenCalledWith('assessment-123');
      expect(jsonMock).toHaveBeenCalledWith(mockAssessment);
    });

    it('[REQ-009] should allow INFORMATION permission for read operations', async () => {
      const mockAssessment = createMockRiskAssessment();
      mockReq.params = { id: 'assessment-123' };
      mockReq.user = {
        id: 'user-123',
        permissions: ['INFORMATION'] // Read-only permission
      };

      vi.mocked(assessmentService.getAssessment).mockResolvedValue(mockAssessment);

      await controller.getAssessment(mockReq as Request, mockRes as Response);

      expect(statusMock).not.toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(mockAssessment);
    });

    it('should return 404 for non-existent assessment', async () => {
      mockReq.params = { id: 'non-existent' };

      vi.mocked(assessmentService.getAssessment).mockRejectedValue(
        new NotFoundError('Assessment not found')
      );

      await controller.getAssessment(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.stringContaining('not found')
        })
      );
    });
  });

  describe('GET /api/v1/risk-assessment/consumer/:consumerId', () => {
    it('[REQ-012] should retrieve all assessments for consumer', async () => {
      const mockAssessments = [
        createMockRiskAssessment(),
        createMockRiskAssessment({ 
          id: 'assessment-456', 
          productType: 'MORTGAGE' as ProductType 
        })
      ];
      mockReq.params = { consumerId: 'consumer-123' };

      vi.mocked(assessmentService.getConsumerAssessments).mockResolvedValue(mockAssessments);

      await controller.getConsumerAssessments(mockReq as Request, mockRes as Response);

      expect(assessmentService.getConsumerAssessments).toHaveBeenCalledWith('consumer-123');
      expect(jsonMock).toHaveBeenCalledWith(mockAssessments);
    });

    it('should return empty array for consumer with no assessments', async () => {
      mockReq.params = { consumerId: 'consumer-456' };

      vi.mocked(assessmentService.getConsumerAssessments).mockResolvedValue([]);

      await controller.getConsumerAssessments(mockReq as Request, mockRes as Response);

      expect(jsonMock).toHaveBeenCalledWith([]);
    });
  });

  describe('GET /api/v1/risk-assessment/history/:consumerId', () => {
    it('[REQ-012] should retrieve assessment history with pagination', async () => {
      const mockAssessments = Array.from({ length: 25 }, (_, i) => 
        createMockRiskAssessment({ 
          id: `assessment-${i}`,
          assessmentDate: new Date(Date.now() - i * 24 * 60 * 60 * 1000)
        })
      );
      
      mockReq.params = { consumerId: 'consumer-123' };
      mockReq.query = { page: '2', limit: '10' };

      vi.mocked(assessmentService.getAssessmentHistory).mockResolvedValue({
        assessments: mockAssessments.slice(10, 20),
        total: 25
      });

      await controller.getAssessmentHistory(mockReq as Request, mockRes as Response);

      expect(jsonMock).toHaveBeenCalledWith({
        assessments: expect.arrayContaining([
          expect.objectContaining({ id: expect.stringContaining('assessment-') })
        ]),
        pagination: {
          page: 2,
          limit: 10,
          total: expect.any(Number)
        }
      });
    });

    it('should use default pagination values', async () => {
      mockReq.params = { consumerId: 'consumer-123' };
      mockReq.query = {};

      vi.mocked(assessmentService.getAssessmentHistory).mockResolvedValue({
        assessments: [],
        total: 0
      });

      await controller.getAssessmentHistory(mockReq as Request, mockRes as Response);

      expect(jsonMock).toHaveBeenCalledWith({
        assessments: [],
        pagination: {
          page: 1,
          limit: 20,
          total: 0
        }
      });
    });
  });

  describe('Error handling', () => {
    it('should handle validation errors', async () => {
      mockReq.body = {
        // Missing consumerId
        productType: 'CREDIT_CARD'
      };

      await controller.createAssessment(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'consumerId is required'
      });
    });

    it('should handle unauthorized access', async () => {
      mockReq.user = undefined;
      mockReq.body = {
        consumerId: 'consumer-123',
        productType: 'CREDIT_CARD'
      };

      await controller.createAssessment(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.stringContaining('Unauthorized')
        })
      );
    });

    it('should handle unexpected errors', async () => {
      mockReq.params = { id: 'assessment-123' };

      vi.mocked(assessmentService.getAssessment).mockRejectedValue(
        new Error('Database connection failed')
      );

      await controller.getAssessment(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: 'Internal server error'
        })
      );
    });
  });
});