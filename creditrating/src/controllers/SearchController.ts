import { Request, Response, NextFunction } from 'express';
import { ConsumerSearchService } from '@services/ConsumerSearchService';
import { SearchRequest } from '@types';
import { ValidationError } from '@utils/errors';

export class SearchController {
  private searchService: ConsumerSearchService;

  constructor(searchService: ConsumerSearchService) {
    this.searchService = searchService;
  }

  public async search(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { firstName, lastName } = req.body as SearchRequest;

      if (!firstName && !lastName) {
        throw new ValidationError('At least one of firstName or lastName must be provided');
      }

      const results = await this.searchService.searchConsumers(firstName, lastName);
      
      res.json({
        results,
        count: results.length
      });
    } catch (error) {
      next(error);
    }
  }
}