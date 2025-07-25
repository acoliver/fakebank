import { DataSource } from 'typeorm';
import { Customer } from '@models/Customer';
import { Config } from '@config/index';
import { logger } from '@utils/logger';

let dataSource: DataSource | null = null;

export async function initializeDatabase(): Promise<DataSource> {
  if (dataSource && dataSource.isInitialized) {
    return dataSource;
  }

  const config = Config.get();
  
  dataSource = new DataSource({
    type: config.database.type,
    database: config.database.database,
    synchronize: config.database.synchronize,
    logging: config.database.logging,
    entities: [Customer],
    migrations: [],
    subscribers: [],
  });

  try {
    await dataSource.initialize();
    logger.info('Database connection established', { 
      database: config.database.database 
    });
    return dataSource;
  } catch (error) {
    logger.error('Failed to connect to database', { error });
    throw error;
  }
}

export async function closeDatabase(): Promise<void> {
  if (dataSource && dataSource.isInitialized) {
    await dataSource.destroy();
    dataSource = null;
    logger.info('Database connection closed');
  }
}

export function getDataSource(): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new Error('Database not initialized');
  }
  return dataSource;
}