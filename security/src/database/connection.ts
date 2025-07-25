import { DataSource } from 'typeorm';
import { User } from '@models/User.js';
import { config } from '@config/index.js';
import { logger } from '@utils/logger.js';

export const AppDataSource = new DataSource({
  type: 'sqlite',
  database: config.database.path,
  synchronize: true,
  logging: false,
  entities: [User],
  migrations: [],
  subscribers: []
});

export async function initializeDatabase(): Promise<void> {
  try {
    await AppDataSource.initialize();
    logger.info('Database connection initialized');
  } catch (error) {
    logger.error('Error initializing database:', error);
    throw error;
  }
}