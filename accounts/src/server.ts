import { createApp } from './app';
import { config } from '@config/index';
import { logger } from '@utils/logger';
import { runStartupChecks, logStartupBanner } from '@utils/startup';
import { AppDataSource } from '@config/database';
import http from 'http';

let server: http.Server | null = null;

const startServer = async (): Promise<void> => {
  try {
    // Display startup banner
    logStartupBanner();
    
    logger.info('Starting accounts service...');

    // Run all startup checks (database, services, etc.)
    await runStartupChecks();

    // Create and start Express app
    const app = createApp();
    
    server = app.listen(config.port, () => {
      logger.info(`Accounts service is running on port ${config.port}`);
      logger.info(`Environment: ${config.env}`);
      if (config.features.swagger) {
        logger.info(`Swagger UI available at: http://localhost:${config.port}/api/docs`);
      }
      logger.info('Service ready to accept requests');
    });

    // Handle server errors
    server.on('error', (error: NodeJS.ErrnoException) => {
      if (error.code === 'EADDRINUSE') {
        logger.error(`Port ${config.port} is already in use`);
      } else {
        logger.error('Server error', error);
      }
      process.exit(1);
    });

  } catch (error) {
    logger.error('Failed to start server', error);
    process.exit(1);
  }
};

// Graceful shutdown handler
async function gracefulShutdown(signal: string): Promise<void> {
  logger.info(`${signal} received, initiating graceful shutdown...`);
  
  const shutdownTimeout = setTimeout(() => {
    logger.error('Graceful shutdown timeout exceeded, forcing exit');
    process.exit(1);
  }, config.startup.shutdownTimeoutMs);
  
  try {
    // Stop accepting new connections
    if (server) {
      logger.info('Closing HTTP server...');
      await new Promise<void>((resolve, reject) => {
        server!.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      logger.info('HTTP server closed');
    }
    
    // Close database connection
    if (AppDataSource.isInitialized) {
      logger.info('Closing database connection...');
      await AppDataSource.destroy();
      logger.info('Database connection closed');
    }
    
    clearTimeout(shutdownTimeout);
    logger.info('Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    clearTimeout(shutdownTimeout);
    logger.error('Error during shutdown', error);
    process.exit(1);
  }
}

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', error);
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled rejection', { reason, promise });
  gracefulShutdown('unhandledRejection');
});

// Start the server
startServer().catch((error) => {
  logger.error('Unhandled error during startup', error);
  process.exit(1);
});