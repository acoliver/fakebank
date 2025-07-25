// Simple logger that works in both server and client environments
const isDevelopment = process.env.NODE_ENV === 'development';
const isTest = process.env.NODE_ENV === 'test';
const isServer = typeof window === 'undefined';

interface LogLevel {
  error: 'error';
  warn: 'warn';
  info: 'info';
  debug: 'debug';
}

const LOG_LEVELS: LogLevel = {
  error: 'error',
  warn: 'warn',
  info: 'info',
  debug: 'debug',
};

class SimpleLogger {
  private level: string;

  constructor() {
    this.level = process.env.LOG_LEVEL || (isDevelopment ? 'debug' : 'info');
  }

  private shouldLog(level: string): boolean {
    if (isTest) return false;
    
    const levels = ['debug', 'info', 'warn', 'error'];
    const currentLevelIndex = levels.indexOf(this.level);
    const messageLevelIndex = levels.indexOf(level);
    
    return messageLevelIndex >= currentLevelIndex;
  }

  private formatMessage(level: string, message: string, meta?: any): string {
    const timestamp = new Date().toISOString();
    const metaStr = meta ? ` ${JSON.stringify(meta)}` : '';
    return `[${timestamp}] [${level.toUpperCase()}] ${message}${metaStr}`;
  }

  error(message: string, meta?: any): void {
    if (this.shouldLog('error')) {
      if (isServer) {
        console.error(this.formatMessage('error', message, meta));
      } else {
        console.error(`[ERROR] ${message}`, meta);
      }
    }
  }

  warn(message: string, meta?: any): void {
    if (this.shouldLog('warn')) {
      if (isServer) {
        console.warn(this.formatMessage('warn', message, meta));
      } else {
        console.warn(`[WARN] ${message}`, meta);
      }
    }
  }

  info(message: string, meta?: any): void {
    if (this.shouldLog('info')) {
      if (isServer) {
        console.info(this.formatMessage('info', message, meta));
      } else {
        console.info(`[INFO] ${message}`, meta);
      }
    }
  }

  debug(message: string, meta?: any): void {
    if (this.shouldLog('debug')) {
      if (isServer) {
        console.log(this.formatMessage('debug', message, meta));
      } else {
        console.log(`[DEBUG] ${message}`, meta);
      }
    }
  }
}

// Create singleton instance
const logger = new SimpleLogger();

export default logger;
export { logger };

/**
 * Log an error with context
 */
export function logError(error: unknown, context?: Record<string, unknown>): void {
  if (error instanceof Error) {
    logger.error(error.message, {
      ...context,
      stack: error.stack,
      name: error.name,
    });
  } else {
    logger.error('Unknown error', {
      ...context,
      error: String(error),
    });
  }
}

/**
 * Log an API request
 */
export function logRequest(
  method: string,
  path: string,
  userId?: string,
  duration?: number,
): void {
  logger.info('API Request', {
    method,
    path,
    userId,
    duration,
  });
}

/**
 * Log a security event
 */
export function logSecurityEvent(
  event: string,
  userId?: string,
  details?: Record<string, unknown>,
): void {
  logger.warn(`Security Event: ${event}`, {
    userId,
    ...details,
  });
}