import { DataSource } from 'typeorm';
import { Customer } from '../../src/models/Customer';

let testDataSource: DataSource | null = null;

export async function setupTestDatabase(): Promise<DataSource> {
  if (testDataSource) {
    await testDataSource.destroy();
  }

  testDataSource = new DataSource({
    type: 'sqlite',
    database: ':memory:',
    synchronize: true,
    logging: false,
    entities: [Customer],
    migrations: [],
    subscribers: [],
  });

  await testDataSource.initialize();
  return testDataSource;
}

export async function cleanupTestDatabase(): Promise<void> {
  if (testDataSource && testDataSource.isInitialized) {
    await testDataSource.destroy();
    testDataSource = null;
  }
}

export async function clearDatabase(): Promise<void> {
  if (!testDataSource || !testDataSource.isInitialized) {
    throw new Error('Test database not initialized');
  }

  const entities = testDataSource.entityMetadatas;
  
  for (const entity of entities) {
    const repository = testDataSource.getRepository(entity.name);
    await repository.query(`DELETE FROM ${entity.tableName}`);
  }
}

export function getTestDataSource(): DataSource {
  if (!testDataSource || !testDataSource.isInitialized) {
    throw new Error('Test database not initialized');
  }
  return testDataSource;
}