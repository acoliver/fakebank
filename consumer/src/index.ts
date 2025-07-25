import express, { Express, Router } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yamljs';
import path from 'path';
import { logger } from '@utils/logger';
import { ErrorHandlerMiddleware } from '@middleware/errorHandler';
import { RateLimiterMiddleware } from '@middleware/rateLimiter';
import { SecurityAuthMiddleware } from '@middleware/securityAuth';
import { CustomerController } from '@controllers/CustomerController';
import { HealthController } from '@controllers/HealthController';
import { CustomerService } from '@services/CustomerService';
import { Customer } from '@models/Customer';
import { Config } from '@config/index';
import { initializeDatabase, closeDatabase, getDataSource } from '@utils/database';
import type { Server } from 'http';

export class Application {
  private app: Express;
  private server: Server | null = null;
  private config = Config.get();

  constructor() {
    this.app = express();
  }

  public async initialize(): Promise<void> {
    logger.info('Initializing application...');
    
    await this.setupDatabase();
    this.setupMiddleware();
    this.setupRoutes();
    this.setupGracefulShutdown();
    
    if (this.config.env !== 'test') {
      await this.seedDatabase();
    }
    
    logger.info('Application initialized successfully');
  }

  private setupMiddleware(): void {
    // Security middleware
    this.app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          ...helmet.contentSecurityPolicy.getDefaultDirectives(),
          "script-src": ["'self'", "'unsafe-inline'"]
        }
      }
    }));
    this.app.use(cors({
      origin: this.config.server.corsOrigins,
      credentials: true
    }));
    
    // Body parsing
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
    
    // Compression
    this.app.use(compression());
    
    // Rate limiting
    this.app.use(RateLimiterMiddleware.create());
    
    // Request logging
    this.app.use((req, _res, next) => {
      logger.info('Incoming request', {
        method: req.method,
        path: req.path,
        ip: req.ip
      });
      next();
    });
  }

  private setupRoutes(): void {
    const customerRepository = getDataSource().getRepository(Customer);
    const customerService = new CustomerService(customerRepository);
    const customerController = new CustomerController(customerService);
    const healthController = new HealthController();
    const authMiddleware = SecurityAuthMiddleware.getInstance();
    
    // Health check routes (no auth required)
    this.app.get('/health', healthController.check.bind(healthController));
    this.app.get('/api/v1/health', healthController.check.bind(healthController));
    
    // Swagger documentation
    try {
      const swaggerDocument = YAML.load(path.join(process.cwd(), 'src/swagger/openapi.yaml'));
      this.app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
    } catch (error) {
      logger.error('Failed to load Swagger documentation', { error });
    }
    
    // API routes
    const apiRouter = Router();
    
    // Customer routes
    apiRouter.get('/customers', 
      authMiddleware.authenticate(), // Any authenticated role
      customerController.findAll.bind(customerController)
    );
    
    apiRouter.post('/customers',
      authMiddleware.authenticate('write'), // CUSTOMER_SERVICE, BRANCH_MANAGER, SUPERVISOR
      customerController.create.bind(customerController)
    );
    
    apiRouter.get('/customers/:id',
      authMiddleware.authenticate(), // Any authenticated role
      customerController.findById.bind(customerController)
    );
    
    apiRouter.put('/customers/:id',
      authMiddleware.authenticate('write'), // CUSTOMER_SERVICE, BRANCH_MANAGER, SUPERVISOR (SSN requires SUPERVISOR)
      customerController.update.bind(customerController)
    );
    
    apiRouter.delete('/customers/:id',
      authMiddleware.authenticate('write'), // CUSTOMER_SERVICE, BRANCH_MANAGER, SUPERVISOR
      customerController.delete.bind(customerController)
    );
    
    apiRouter.delete('/customers/:id/purge',
      authMiddleware.authenticate('purge'), // SUPERVISOR only
      customerController.purge.bind(customerController)
    );
    
    apiRouter.post('/customers/search',
      authMiddleware.authenticate(), // Any authenticated role
      customerController.search.bind(customerController)
    );
    
    
    // Mount API router
    this.app.use('/api/v1', apiRouter);
    
    // Error handling middleware (must be last)
    this.app.use(ErrorHandlerMiddleware.handle);
  }

  private async setupDatabase(): Promise<void> {
    await initializeDatabase();
  }

  private async seedDatabase(): Promise<void> {
    const repository = getDataSource().getRepository(Customer);
    const count = await repository.count();
    
    if (count === 0) {
      logger.info('Database empty, generating seed data...');
      const service = new CustomerService(repository);
      await service.generateSeedData(10);
      logger.info('Seed data generated');
    }
  }

  public async start(): Promise<Server> {
    return new Promise((resolve) => {
      this.server = this.app.listen(this.config.server.port, this.config.server.host, () => {
        logger.info('Server started', {
          port: this.config.server.port,
          host: this.config.server.host,
          env: this.config.env
        });
        resolve(this.server!);
      });
    });
  }

  public async stop(): Promise<void> {
    if (this.server) {
      await new Promise<void>((resolve) => {
        this.server!.close(() => {
          logger.info('Server stopped');
          resolve();
        });
      });
    }
    
    await closeDatabase();
  }
  
  public getApp(): Express {
    return this.app;
  }

  private setupGracefulShutdown(): void {
    const shutdown = async (signal: string): Promise<void> => {
      logger.info(`${signal} received, shutting down gracefully`);
      await this.stop();
      process.exit(0);
    };
    
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  }
}

async function main(): Promise<void> {
  const app = new Application();
  
  try {
    await app.initialize();
    await app.start();
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error('Failed to start application:', { error: errorMessage });
    process.exit(1);
  }
}

// Only run main if this file is being executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}