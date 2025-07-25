import { Request, Response } from 'express';
import { RiskAssessmentService } from '../services/RiskAssessmentService.js';
import type { ProductType } from '../domain-types/index.js';
import { ValidationError, UnauthorizedError, ForbiddenError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

export class RiskAssessmentController {
  private service: RiskAssessmentService;

  constructor(service: RiskAssessmentService) {
    this.service = service;
  }

  public async createAssessment(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      // Check authentication
      if (!req.user) {
        throw new UnauthorizedError();
      }

      // Check permissions - need CUSTOMER_SERVICE for write
      if (!req.user.permissions?.includes('CUSTOMER_SERVICE')) {
        throw new ForbiddenError('Insufficient permissions');
      }

      const { consumerId, productType } = req.body as { consumerId?: string; productType?: ProductType };
      
      // Validate inputs
      if (!consumerId) {
        throw new ValidationError('consumerId is required');
      }
      
      if (!productType) {
        throw new ValidationError('productType is required');
      }
      
      const validProductTypes: ProductType[] = ['CREDIT_CARD', 'PERSONAL_LOAN', 'MORTGAGE', 'AUTO_LOAN'];
      if (!validProductTypes.includes(productType)) {
        throw new ValidationError('Invalid productType');
      }

      const result = await this.service.createAssessment(consumerId, productType);
      
      logger.info('Risk assessment created', { 
        assessmentId: result.id,
        consumerId,
        productType,
        userId: req.user.id 
      });
      
      res.status(201).json(result);
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ error: error.message });
      } else if (error instanceof UnauthorizedError) {
        res.status(401).json({ error: 'Unauthorized' });
      } else if (error instanceof ForbiddenError) {
        res.status(403).json({ error: error.message });
      } else {
        logger.error('Error creating assessment', { error });
        res.status(500).json({ error: 'Internal server error' });
      }
    }
  }

  public async getAssessment(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      // Check authentication
      if (!req.user) {
        throw new UnauthorizedError();
      }

      // INFORMATION permission is sufficient for reads
      if (!req.user.permissions?.includes('INFORMATION') && 
          !req.user.permissions?.includes('CUSTOMER_SERVICE')) {
        throw new ForbiddenError('Insufficient permissions');
      }

      const { id } = req.params;
      
      if (!id) {
        throw new ValidationError('Assessment ID is required');
      }

      const result = await this.service.getAssessment(id);
      res.json(result);
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ error: error.message });
      } else if (error instanceof UnauthorizedError) {
        res.status(401).json({ error: 'Unauthorized' });
      } else if (error instanceof ForbiddenError) {
        res.status(403).json({ error: error.message });
      } else if (error instanceof Error && error.message.includes('not found')) {
        res.status(404).json({ error: 'Assessment not found' });
      } else {
        logger.error('Error getting assessment', { error });
        res.status(500).json({ error: 'Internal server error' });
      }
    }
  }

  public async getConsumerAssessments(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      // Check authentication
      if (!req.user) {
        throw new UnauthorizedError();
      }

      // INFORMATION permission is sufficient for reads
      if (!req.user.permissions?.includes('INFORMATION') && 
          !req.user.permissions?.includes('CUSTOMER_SERVICE')) {
        throw new ForbiddenError('Insufficient permissions');
      }

      const { consumerId } = req.params;
      
      if (!consumerId) {
        throw new ValidationError('Consumer ID is required');
      }

      const results = await this.service.getConsumerAssessments(consumerId);
      res.json(results);
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ error: error.message });
      } else if (error instanceof UnauthorizedError) {
        res.status(401).json({ error: 'Unauthorized' });
      } else if (error instanceof ForbiddenError) {
        res.status(403).json({ error: error.message });
      } else {
        logger.error('Error getting consumer assessments', { error });
        res.status(500).json({ error: 'Internal server error' });
      }
    }
  }

  public async getAssessmentHistory(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      // Check authentication
      if (!req.user) {
        throw new UnauthorizedError();
      }

      // INFORMATION permission is sufficient for reads
      if (!req.user.permissions?.includes('INFORMATION') && 
          !req.user.permissions?.includes('CUSTOMER_SERVICE')) {
        throw new ForbiddenError('Insufficient permissions');
      }

      const { consumerId } = req.params;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      
      if (!consumerId) {
        throw new ValidationError('Consumer ID is required');
      }

      const { assessments, total } = await this.service.getAssessmentHistory(
        consumerId,
        page,
        limit
      );
      
      res.json({
        assessments,
        pagination: {
          page,
          limit,
          total
        }
      });
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ error: error.message });
      } else if (error instanceof UnauthorizedError) {
        res.status(401).json({ error: 'Unauthorized' });
      } else if (error instanceof ForbiddenError) {
        res.status(403).json({ error: error.message });
      } else {
        logger.error('Error getting assessment history', { error });
        res.status(500).json({ error: 'Internal server error' });
      }
    }
  }
}