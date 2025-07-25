import { cleanEnv, str, num, bool, EnvError } from 'envalid';
import { logger } from './logger';

export interface EnvironmentConfig {
  NODE_ENV: string;
  PORT: number;
  LOG_LEVEL: string;
  DATABASE_PATH: string;
  CONSUMER_SERVICE_URL: string;
  SECURITY_SERVICE_URL: string;
  ENABLE_SWAGGER: boolean;
  MAX_HISTORY_MONTHS: number;
  STATEMENT_DAY: number;
  REQUEST_TIMEOUT: number;
  SERVICE_NAME: string;
  CORRELATION_ID_HEADER: string;
  MAX_RETRY_ATTEMPTS: number;
  RETRY_DELAY_MS: number;
  SHUTDOWN_TIMEOUT_MS: number;
}

/**
 * Validates and returns environment configuration
 * Throws an error with helpful messages if validation fails
 */
export function validateEnvironment(): EnvironmentConfig {
  try {
    const env = cleanEnv(process.env, {
      NODE_ENV: str({ 
        default: 'development', 
        choices: ['development', 'test', 'production'],
        desc: 'Application environment (development, test, or production)'
      }),
      PORT: num({ 
        default: 3002,
        desc: 'Port number for the accounts service'
      }),
      LOG_LEVEL: str({ 
        default: 'info', 
        choices: ['error', 'warn', 'info', 'debug'],
        desc: 'Logging level (error, warn, info, or debug)'
      }),
      DATABASE_PATH: str({ 
        default: './data/accounts.db',
        desc: 'Path to SQLite database file'
      }),
      CONSUMER_SERVICE_URL: str({ 
        default: 'http://localhost:3001',
        desc: 'Base URL for the consumer service'
      }),
      SECURITY_SERVICE_URL: str({ 
        default: 'http://localhost:3000',
        desc: 'Base URL for the security service'
      }),
      ENABLE_SWAGGER: bool({ 
        default: true,
        desc: 'Enable Swagger API documentation'
      }),
      MAX_HISTORY_MONTHS: num({ 
        default: 24,
        desc: 'Maximum months of transaction history to keep'
      }),
      STATEMENT_DAY: num({ 
        default: 15,
        desc: 'Day of month for statement generation (1-28)'
      }),
      REQUEST_TIMEOUT: num({ 
        default: 30000,
        desc: 'Request timeout in milliseconds'
      }),
      SERVICE_NAME: str({
        default: 'accounts-service',
        desc: 'Name of the service for logging and identification'
      }),
      CORRELATION_ID_HEADER: str({
        default: 'x-correlation-id',
        desc: 'Header name for request correlation ID'
      }),
      MAX_RETRY_ATTEMPTS: num({
        default: 3,
        desc: 'Maximum number of retry attempts for external service connections'
      }),
      RETRY_DELAY_MS: num({
        default: 1000,
        desc: 'Delay between retry attempts in milliseconds'
      }),
      SHUTDOWN_TIMEOUT_MS: num({
        default: 10000,
        desc: 'Maximum time to wait for graceful shutdown in milliseconds'
      })
    });

    // Additional validation
    if (env.STATEMENT_DAY < 1 || env.STATEMENT_DAY > 28) {
      throw new Error('STATEMENT_DAY must be between 1 and 28');
    }

    if (env.MAX_HISTORY_MONTHS < 1) {
      throw new Error('MAX_HISTORY_MONTHS must be at least 1');
    }

    if (env.REQUEST_TIMEOUT < 1000) {
      throw new Error('REQUEST_TIMEOUT must be at least 1000ms');
    }

    if (env.MAX_RETRY_ATTEMPTS < 0) {
      throw new Error('MAX_RETRY_ATTEMPTS cannot be negative');
    }

    if (env.RETRY_DELAY_MS < 100) {
      throw new Error('RETRY_DELAY_MS must be at least 100ms');
    }

    if (env.SHUTDOWN_TIMEOUT_MS < 1000) {
      throw new Error('SHUTDOWN_TIMEOUT_MS must be at least 1000ms');
    }

    // Log environment configuration (excluding sensitive data)
    logger.info('Environment configuration validated', {
      NODE_ENV: env.NODE_ENV,
      PORT: env.PORT,
      LOG_LEVEL: env.LOG_LEVEL,
      SERVICE_NAME: env.SERVICE_NAME,
      ENABLE_SWAGGER: env.ENABLE_SWAGGER,
      MAX_HISTORY_MONTHS: env.MAX_HISTORY_MONTHS,
      STATEMENT_DAY: env.STATEMENT_DAY,
      REQUEST_TIMEOUT: env.REQUEST_TIMEOUT,
      MAX_RETRY_ATTEMPTS: env.MAX_RETRY_ATTEMPTS,
      RETRY_DELAY_MS: env.RETRY_DELAY_MS,
      SHUTDOWN_TIMEOUT_MS: env.SHUTDOWN_TIMEOUT_MS
    });

    return env;
  } catch (error) {
    if (error instanceof EnvError) {
      logger.error('Environment validation failed', {
        message: error.message,
        errors: error.message
      });
      
      // Provide helpful error message
      console.error('\n🚫 Environment Configuration Error\n');
      console.error('The following environment variables are missing or invalid:\n');
      console.error(error.message);
      console.error('\nPlease check your .env file or environment variables.');
      console.error('Run with NODE_ENV=development for default values.\n');
    } else if (error instanceof Error) {
      logger.error('Environment validation failed', { error: error.message });
      console.error('\n🚫 Environment Configuration Error\n');
      console.error(error.message);
    }
    
    throw error;
  }
}

/**
 * Get validated environment configuration
 * This should be called once at startup
 */
export const env = validateEnvironment();