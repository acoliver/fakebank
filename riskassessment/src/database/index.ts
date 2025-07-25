import { DataSource } from 'typeorm';
import { RiskAssessment } from '../models/RiskAssessment.js';
import config from '../config/index.js';

export const AppDataSource = new DataSource({
  type: 'sqlite',
  database: config.environment === 'test' ? ':memory:' : './data/risk-assessment.db',
  synchronize: true,
  logging: config.environment === 'development',
  entities: [RiskAssessment],
  migrations: ['src/migrations/*.ts'],
  subscribers: []
});

export async function initializeDatabase(): Promise<void> {
  await AppDataSource.initialize();
  
  // TypeORM already creates indexes based on the @Index decorators in the entity
  // No need for additional manual index creation
}