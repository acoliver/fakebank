import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { config } from '@config/index.js';
import { logger } from '@utils/logger.js';
import { HealthController } from '@controllers/HealthController.js';
import { AuthController } from '@controllers/AuthController.js';
import { UserController } from '@controllers/UserController.js';
import { authenticate, authorize } from '@middleware/auth.js';
import { errorHandler } from '@middleware/errorHandler.js';
import { loginRateLimiter } from '@middleware/rateLimiter.js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const swaggerDocument = JSON.parse(readFileSync(join(__dirname, 'swagger.json'), 'utf-8'));

const app = express();

// Security middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Controllers
const healthController = new HealthController();
const authController = new AuthController();
const userController = new UserController();

// Swagger UI (only in development)
if (config.env !== 'production') {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}

// Routes
app.get('/api/v1/health', (req, res) => healthController.health(req, res));

// Auth routes
app.post('/api/v1/auth/login', loginRateLimiter, (req, res, next) => 
  authController.login(req, res, next)
);
app.post('/api/v1/auth/verify', (req, res, next) => 
  authController.verify(req, res, next)
);
app.post('/api/v1/auth/refresh', (req, res, next) => 
  authController.refresh(req, res, next)
);

// User routes
app.get('/api/v1/users', authenticate, authorize('SUPERVISOR'), (req, res, next) => 
  userController.list(req, res, next)
);
app.post('/api/v1/users', authenticate, authorize('SUPERVISOR'), (req, res, next) => 
  userController.create(req, res, next)
);
app.get('/api/v1/users/:id', authenticate, (req, res, next) => 
  userController.get(req, res, next)
);
app.put('/api/v1/users/:id', authenticate, authorize('SUPERVISOR'), (req, res, next) => 
  userController.update(req, res, next)
);
app.delete('/api/v1/users/:id', authenticate, authorize('SUPERVISOR'), (req, res, next) => 
  userController.delete(req, res, next)
);

// Error handling middleware
app.use(errorHandler);

const startServer = async (): Promise<void> => {
  try {
    // Initialize database
    const { initializeDatabase } = await import('./database/connection.js');
    await initializeDatabase();
    
    // Seed database with initial data
    const { seedDatabase } = await import('./database/seed.js');
    await seedDatabase();
    
    app.listen(config.port, () => {
      logger.info(`Security service started on port ${config.port}`);
      logger.info(`Environment: ${config.env}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Handle uncaught errors
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

// Start the server
void startServer();