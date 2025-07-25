import 'reflect-metadata';
import { createApp } from './app';
import { initializeDatabase, closeDatabase } from '@database/connection';
import { config } from '@utils/config';
import { logger } from '@utils/logger';

async function start(): Promise<void> {
  try {
    logger.info('Credit Rating Service starting...');
    
    const dataSource = await initializeDatabase();
    
    // Dynamic import for Docker compatibility
    let SecurityClient: any;
    if (process.env['USE_MOCK_SECURITY'] === 'true') {
      const mockModule = await import('./mocks/security-client.js');
      SecurityClient = mockModule.SecurityClient;
    } else {
      const realModule = await import('@fakebank/security-client');
      SecurityClient = realModule.SecurityClient;
    }
    
    const securityClient = new SecurityClient({
      baseUrl: config.SECURITY_SERVICE_URL
    });
    
    const app = createApp(dataSource, securityClient);
    
    const server = app.listen(config.PORT, () => {
      logger.info(`Credit Rating Service listening on port ${config.PORT}`);
    });
    
    process['on']('SIGTERM', () => {
      logger.info('SIGTERM received, shutting down gracefully...');
      server.close(() => {
        void closeDatabase().then(() => {
          process['exit'](0);
        });
      });
    });
    
    process['on']('SIGINT', () => {
      logger.info('SIGINT received, shutting down gracefully...');
      server.close(() => {
        void closeDatabase().then(() => {
          process['exit'](0);
        });
      });
    });
  } catch (error) {
    logger.error('Failed to start Credit Rating Service', error);
    process['exit'](1);
  }
}

void start();