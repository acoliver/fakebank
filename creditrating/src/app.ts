import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { DataSource } from 'typeorm';
import { createRoutes } from './routes';
import { errorHandler } from '@middleware/errorHandler';
import { config } from '@utils/config';
import { logger } from '@utils/logger';

export function createApp(dataSource: DataSource, securityClient: any): Application {
  const app = express();
  
  app.use(helmet());
  app.use(cors({
    origin: config.CORS_ORIGIN,
    credentials: true
  }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  
  app.use((req, _res, next) => {
    logger.info(`${req.method} ${req.path}`, {
      ip: req.ip,
      userAgent: req.get('user-agent')
    });
    next();
  });
  
  const routes = createRoutes(dataSource, securityClient);
  app.use(routes);
  
  app.use(errorHandler);
  
  return app;
}