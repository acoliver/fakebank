import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './config/index.js';
import { logger } from './utils/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authenticate } from './middleware/authMiddleware.js';
import { RiskAssessmentService } from './services/RiskAssessmentService.js';
import { RiskCalculationService } from './services/RiskCalculationService.js';
import { RiskAssessmentController } from './controllers/RiskAssessmentController.js';
import { initializeDatabase, AppDataSource } from './database/index.js';
import { CustomerClient } from '@fakebank/customer-client';
import { AccountsClient } from '@fakebank/accounts-client';
import { CreditRatingClient } from '@fakebank/credit-rating-client';

export const app: Application = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// Health check
app.get('/health', (_req, res) => {
  try {
    // Check database connection
    const dbStatus = AppDataSource.isInitialized ? 'connected' : 'disconnected';
    
    res.json({ 
      status: 'healthy', 
      service: 'risk-assessment',
      timestamp: new Date().toISOString(),
      database: dbStatus
    });
  } catch (error) {
    res.status(503).json({ 
      status: 'unhealthy', 
      service: 'risk-assessment',
      error: 'Database check failed'
    });
  }
});

// Initialize services and controllers
let controller: RiskAssessmentController;

async function initializeApp(): Promise<void> {
  try {
    // Initialize database
    await initializeDatabase();
    logger.info('Database connection established');

    // Initialize service clients
    const consumerClient = new CustomerClient({
      baseUrl: config.services.consumerServiceUrl,
      apiKey: 'risk-assessment-service'
    });
    const accountClient = new AccountsClient({
      baseUrl: config.services.accountServiceUrl
    });
    const creditRatingClient = new CreditRatingClient({
      baseUrl: config.services.creditRatingServiceUrl,
      getAuthToken: async () => 'risk-assessment-service'
    });
    
    // Initialize services
    const calculationService = new RiskCalculationService();
    const assessmentService = new RiskAssessmentService(
      consumerClient,
      accountClient,
      creditRatingClient,
      calculationService
    );

    // Initialize controller
    controller = new RiskAssessmentController(assessmentService);

    // Routes
    app.post(
      '/api/v1/risk-assessment',
      authenticate,
      (req, res) => controller.createAssessment(req, res)
    );

    app.get(
      '/api/v1/risk-assessment/:id',
      authenticate,
      (req, res) => controller.getAssessment(req, res)
    );

    app.get(
      '/api/v1/risk-assessment/consumer/:consumerId',
      authenticate,
      (req, res) => controller.getConsumerAssessments(req, res)
    );

    app.get(
      '/api/v1/risk-assessment/history/:consumerId',
      authenticate,
      (req, res) => controller.getAssessmentHistory(req, res)
    );

    // Error handler
    app.use(errorHandler);

    // Start server only if not in test environment
    if (process.env.NODE_ENV !== 'test') {
      const port = config.port;
      app.listen(port, () => {
        logger.info(`Risk Assessment Service listening on port ${port}`);
      });
    }
  } catch (error) {
    logger.error('Failed to initialize application', { error });
    process.exit(1);
  }
}

// Handle uncaught errors
process.on('unhandledRejection', (reason: unknown) => {
  logger.error('Unhandled Rejection:', { reason });
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', { error });
  process.exit(1);
});

// Start the application if not in test mode
if (process.env.NODE_ENV !== 'test') {
  initializeApp().catch(error => {
    logger.error('Unhandled error during initialization', { error });
    process.exit(1);
  });
}

// Export for testing
export { initializeApp };