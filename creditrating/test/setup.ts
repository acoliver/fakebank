import { beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import { DataSource } from 'typeorm';

let dataSource: DataSource | null = null;

beforeAll(async () => {
  process.env['NODE_ENV'] = 'test';
  process.env['DATABASE_PATH'] = ':memory:';
  process.env['LOG_LEVEL'] = 'error';
  process.env['SECURITY_SERVICE_URL'] = 'http://localhost:3001';
});

beforeEach(async () => {
  if (dataSource && dataSource.isInitialized) {
    await dataSource.synchronize(true);
  }
});

afterEach(async () => {
  if (dataSource && dataSource.isInitialized) {
    const entities = dataSource.entityMetadatas;
    for (const entity of entities) {
      const repository = dataSource.getRepository(entity.name);
      await repository.clear();
    }
  }
});

afterAll(async () => {
  if (dataSource && dataSource.isInitialized) {
    await dataSource.destroy();
  }
});

export const setTestDataSource = (ds: DataSource): void => {
  dataSource = ds;
};