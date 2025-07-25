import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Consumer } from '@models/Consumer';
import { Account } from '@models/Account';
import { PublicRecord } from '@models/PublicRecord';
import { Inquiry } from '@models/Inquiry';
import { Employment } from '@models/Employment';
import { config } from '@utils/config';
import { logger } from '@utils/logger';

export const AppDataSource = new DataSource({
  type: 'sqlite',
  database: config.DATABASE_PATH,
  synchronize: config.NODE_ENV !== 'production',
  logging: config.NODE_ENV === 'development',
  entities: [Consumer, Account, PublicRecord, Inquiry, Employment],
  migrations: [],
  subscribers: []
});

export async function initializeDatabase(): Promise<DataSource> {
  try {
    await AppDataSource.initialize();
    logger.info('Database connection established');
    return AppDataSource;
  } catch (error) {
    logger.error('Failed to connect to database', error);
    throw error;
  }
}

export async function closeDatabase(): Promise<void> {
  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy();
    logger.info('Database connection closed');
  }
}