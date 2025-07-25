import 'reflect-metadata';
import { AppDataSource, initializeDatabase } from '@database/connection';
import { DataGeneratorService } from '@services/DataGeneratorService';
import { logger } from '@utils/logger';
import { Consumer } from '@models/Consumer';
import { Account } from '@models/Account';
import { PublicRecord } from '@models/PublicRecord';
import { Inquiry } from '@models/Inquiry';
import { Employment } from '@models/Employment';

async function seed(): Promise<void> {
  try {
    logger.info('Starting database seeding...');
    
    await initializeDatabase();
    
    const dataGenerator = new DataGeneratorService(
      AppDataSource.getRepository(Consumer),
      AppDataSource.getRepository(Account),
      AppDataSource.getRepository(PublicRecord),
      AppDataSource.getRepository(Inquiry),
      AppDataSource.getRepository(Employment)
    );
    
    await dataGenerator.generateTestData(500);
    
    logger.info('Database seeding completed successfully');
    process['exit'](0);
  } catch (error) {
    logger.error('Database seeding failed', error);
    process['exit'](1);
  }
}

if (require.main === module) {
  void seed();
}