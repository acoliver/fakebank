import 'reflect-metadata';
import express, { Application } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import { requestLogger } from '@middleware/requestLogger';
import { errorHandler } from '@middleware/errorHandler';
import routes from '@routes/index';
import { config } from '@config/index';
import { logger } from '@utils/logger';
import { configureSwagger } from './swagger/swaggerConfig';

export const createApp = (): Application => {
  const app = express();

  // Security middleware
  app.use(helmet());
  app.use(cors());
  app.use(compression());

  // Body parsing middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Request logging
  app.use(requestLogger);

  // API routes
  app.use(routes);

  // Swagger documentation
  if (config.features.swagger) {
    configureSwagger(app);
  }

  // Error handling middleware (must be last)
  app.use(errorHandler);

  return app;
};