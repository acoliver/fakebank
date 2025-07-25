import { DataSource } from 'typeorm';
import { Account } from '@models/Account';
import { AccountSnapshot } from '@models/AccountSnapshot';
import { config } from '@config/index';

export const AppDataSource = new DataSource({
  type: 'sqlite',
  database: config.database.path,
  synchronize: config.env !== 'production',
  logging: config.env === 'development',
  entities: [Account, AccountSnapshot],
  migrations: [],
  subscribers: [],
});