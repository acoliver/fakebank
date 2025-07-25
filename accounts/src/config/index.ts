import { env } from '@utils/environment';

export const config = {
  env: env.NODE_ENV,
  port: env.PORT,
  logLevel: env.LOG_LEVEL,
  serviceName: env.SERVICE_NAME,
  database: {
    path: env.DATABASE_PATH,
  },
  services: {
    consumer: {
      baseUrl: env.CONSUMER_SERVICE_URL,
      timeout: env.REQUEST_TIMEOUT,
    },
    security: {
      baseUrl: env.SECURITY_SERVICE_URL,
      timeout: env.REQUEST_TIMEOUT,
    },
  },
  features: {
    swagger: env.ENABLE_SWAGGER,
    maxHistoryMonths: env.MAX_HISTORY_MONTHS,
    statementDay: env.STATEMENT_DAY,
  },
  startup: {
    maxRetryAttempts: env.MAX_RETRY_ATTEMPTS,
    retryDelayMs: env.RETRY_DELAY_MS,
    shutdownTimeoutMs: env.SHUTDOWN_TIMEOUT_MS,
  },
  correlation: {
    headerName: env.CORRELATION_ID_HEADER,
  },
};