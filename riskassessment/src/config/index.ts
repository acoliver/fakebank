import dotenv from 'dotenv';

dotenv.config();

export const config = {
  environment: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3009', 10),
  logLevel: process.env.LOG_LEVEL || 'debug',
  
  database: {
    url: process.env.DATABASE_URL || `postgresql://${process.env.DB_USERNAME || 'riskassessment'}:${process.env.DB_PASSWORD || 'changeme'}@${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || '5432'}/${process.env.DB_DATABASE || 'riskassessment'}`,
    ssl: process.env.NODE_ENV === 'production'
  },
  
  services: {
    consumerServiceUrl: process.env.CONSUMER_SERVICE_URL || 'http://localhost:3000',
    accountServiceUrl: process.env.ACCOUNT_SERVICE_URL || 'http://localhost:3002',
    creditRatingServiceUrl: process.env.CREDIT_RATING_SERVICE_URL || 'http://localhost:3003',
    securityServiceUrl: process.env.SECURITY_SERVICE_URL || 'http://localhost:3001'
  },
  
  cache: {
    ttlMinutes: parseInt(process.env.CACHE_TTL_MINUTES || '5', 10)
  },
  
  internalApiKey: process.env.INTERNAL_API_KEY || 'changeme'
};

export default config;

export function validateConfig(): void {
  const required = [
    'DB_HOST',
    'DB_USERNAME',
    'DB_PASSWORD',
    'DB_DATABASE',
    'CONSUMER_SERVICE_URL',
    'ACCOUNT_SERVICE_URL',
    'CREDIT_RATING_SERVICE_URL',
    'SECURITY_SERVICE_URL',
    'INTERNAL_API_KEY'
  ];
  
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}