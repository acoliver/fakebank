#!/usr/bin/env tsx

import 'reflect-metadata';
import { AppDataSource, initializeDatabase, closeDatabase } from '../src/database/connection';
import { DataGeneratorService } from '../src/services/DataGeneratorService';
import { Consumer } from '../src/models/Consumer';
import { Account } from '../src/models/Account';
import { PublicRecord } from '../src/models/PublicRecord';
import { Inquiry } from '../src/models/Inquiry';
import { Employment } from '../src/models/Employment';
import { logger } from '../src/utils/logger';

async function generateTestData(): Promise<void> {
  const count = parseInt(process.argv[2] || '500', 10);
  
  try {
    logger.info(`Starting test data generation for ${count} consumers...`);
    
    // Initialize database
    await initializeDatabase();
    
    // Clear existing data
    logger.info('Clearing existing data...');
    await AppDataSource.getRepository(Employment).delete({});
    await AppDataSource.getRepository(Inquiry).delete({});
    await AppDataSource.getRepository(PublicRecord).delete({});
    await AppDataSource.getRepository(Account).delete({});
    await AppDataSource.getRepository(Consumer).delete({});
    
    // Generate new data
    const dataGenerator = new DataGeneratorService(
      AppDataSource.getRepository(Consumer),
      AppDataSource.getRepository(Account),
      AppDataSource.getRepository(PublicRecord),
      AppDataSource.getRepository(Inquiry),
      AppDataSource.getRepository(Employment)
    );
    
    await dataGenerator.generateTestData(count);
    
    // Summary statistics
    const consumerCount = await AppDataSource.getRepository(Consumer).count();
    const accountCount = await AppDataSource.getRepository(Account).count();
    const publicRecordCount = await AppDataSource.getRepository(PublicRecord).count();
    const inquiryCount = await AppDataSource.getRepository(Inquiry).count();
    const employmentCount = await AppDataSource.getRepository(Employment).count();
    
    logger.info('Test data generation completed successfully');
    logger.info(`Summary:
      - Consumers: ${consumerCount}
      - Accounts: ${accountCount}
      - Public Records: ${publicRecordCount}
      - Inquiries: ${inquiryCount}
      - Employment Records: ${employmentCount}
    `);
    
    await closeDatabase();
    process.exit(0);
  } catch (error) {
    logger.error('Test data generation failed', error);
    await closeDatabase();
    process.exit(1);
  }
}

// Execute if run directly
if (require.main === module) {
  void generateTestData();
}