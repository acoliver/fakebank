import { Router } from 'express';
import { DataSource } from 'typeorm';
import { SearchController } from '@controllers/SearchController';
import { CreditReportController } from '@controllers/CreditReportController';
import { HealthController } from '@controllers/HealthController';
import { ConsumerSearchService } from '@services/ConsumerSearchService';
import { CreditReportService } from '@services/CreditReportService';
import { createAuthMiddleware } from '@middleware/authMiddleware';
import { Consumer } from '@models/Consumer';
import { Account } from '@models/Account';
import { PublicRecord } from '@models/PublicRecord';
import { Inquiry } from '@models/Inquiry';
import { Employment } from '@models/Employment';

export function createRoutes(dataSource: DataSource, securityClient: any): Router {
  const router = Router();
  
  const consumerRepo = dataSource.getRepository(Consumer);
  const accountRepo = dataSource.getRepository(Account);
  const publicRecordRepo = dataSource.getRepository(PublicRecord);
  const inquiryRepo = dataSource.getRepository(Inquiry);
  const employmentRepo = dataSource.getRepository(Employment);
  
  const searchService = new ConsumerSearchService(consumerRepo);
  const creditReportService = new CreditReportService(
    consumerRepo,
    accountRepo,
    publicRecordRepo,
    inquiryRepo,
    employmentRepo
  );
  
  const searchController = new SearchController(searchService);
  const creditReportController = new CreditReportController(creditReportService);
  const healthController = new HealthController(dataSource);
  
  const authMiddleware = createAuthMiddleware(securityClient);
  
  router.get('/api/v1/health', (req, res) => healthController.health(req, res));
  
  router.post('/api/v1/search', authMiddleware, (req, res, next) => 
    searchController.search(req, res, next)
  );
  
  router.post('/api/v1/credit-report/soft', authMiddleware, (req, res, next) => 
    creditReportController.softPull(req, res, next)
  );
  
  router.post('/api/v1/credit-report/hard', authMiddleware, (req, res, next) => 
    creditReportController.hardPull(req, res, next)
  );
  
  return router;
}