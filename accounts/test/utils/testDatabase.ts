import { DataSource } from 'typeorm';
import { Account } from '@models/Account';
import { AccountSnapshot } from '@models/AccountSnapshot';

let testDataSource: DataSource;

export async function createTestDatabase(): Promise<DataSource> {
  testDataSource = new DataSource({
    type: 'sqlite',
    database: ':memory:',
    synchronize: true,
    logging: false,
    entities: [Account, AccountSnapshot],
  });

  await testDataSource.initialize();
  return testDataSource;
}

export async function closeTestDatabase(): Promise<void> {
  if (testDataSource && testDataSource.isInitialized) {
    await testDataSource.destroy();
  }
}

export async function clearTestDatabase(): Promise<void> {
  if (testDataSource && testDataSource.isInitialized) {
    const entities = testDataSource.entityMetadatas;
    
    for (const entity of entities) {
      const repository = testDataSource.getRepository(entity.name);
      await repository.clear();
    }
  }
}

export function getTestDataSource(): DataSource {
  if (!testDataSource || !testDataSource.isInitialized) {
    throw new Error('Test database not initialized');
  }
  return testDataSource;
}