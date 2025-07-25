import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

interface Config {
  NODE_ENV: string;
  PORT: number;
  DATABASE_PATH: string;
  LOG_LEVEL: string;
  SECURITY_SERVICE_URL: string;
  SERVICE_NAME: string;
  CORS_ORIGIN: string;
}

const getEnvVar = (key: string, defaultValue?: string): string => {
  const value = process.env[key];
  if (!value && !defaultValue) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value || defaultValue || '';
};

export const config: Config = {
  NODE_ENV: getEnvVar('NODE_ENV', 'development'),
  PORT: parseInt(getEnvVar('PORT', '3003'), 10),
  DATABASE_PATH: getEnvVar('DATABASE_PATH', './creditrating.db'),
  LOG_LEVEL: getEnvVar('LOG_LEVEL', 'info'),
  SECURITY_SERVICE_URL: getEnvVar('SECURITY_SERVICE_URL', 'http://localhost:3001'),
  SERVICE_NAME: getEnvVar('SERVICE_NAME', 'credit-rating-service'),
  CORS_ORIGIN: getEnvVar('CORS_ORIGIN', '*')
};