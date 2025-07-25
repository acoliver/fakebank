import winston from 'winston';
import { AsyncLocalStorage } from 'async_hooks';

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

// AsyncLocalStorage for request context
export const requestContext = new AsyncLocalStorage<{ correlationId?: string }>();

// Custom format for development (human-readable)
const devFormat = printf(({ level, message, timestamp, stack, correlationId, ...metadata }) => {
  let log = `${timestamp} [${level}]`;
  
  if (correlationId) {
    log += ` [${correlationId}]`;
  }
  
  log += `: ${message}`;
  
  if (Object.keys(metadata).length > 0) {
    log += ` ${JSON.stringify(metadata)}`;
  }
  
  if (stack) {
    log += `\n${stack}`;
  }
  
  return log;
});

// Custom format for production (JSON with correlation ID)
const prodFormat = combine(
  timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
  errors({ stack: true }),
  printf((info) => {
    const context = requestContext.getStore();
    const correlationId = context?.correlationId || info.correlationId;
    
    const logEntry: any = {
      timestamp: info.timestamp,
      level: info.level,
      message: info.message,
      service: process.env.SERVICE_NAME || 'accounts-service',
      environment: process.env.NODE_ENV
    };
    
    if (correlationId) {
      logEntry.correlationId = correlationId;
    }
    
    if (info.stack) {
      logEntry.stack = info.stack;
    }
    
    // Add any additional fields
    Object.keys(info).forEach(key => {
      if (!['timestamp', 'level', 'message', 'stack', 'correlationId'].includes(key)) {
        logEntry[key] = (info as any)[key];
      }
    });
    
    return JSON.stringify(logEntry);
  })
);

// Determine log level based on environment
const getLogLevel = (): string => {
  if (process.env.LOG_LEVEL) {
    return process.env.LOG_LEVEL;
  }
  
  switch (process.env.NODE_ENV) {
    case 'production':
      return 'info';
    case 'test':
      return 'error';
    default:
      return 'debug';
  }
};

// Create logger instance
const logger = winston.createLogger({
  level: getLogLevel(),
  defaultMeta: {
    service: process.env.SERVICE_NAME || 'accounts-service',
    environment: process.env.NODE_ENV || 'development'
  },
  // Use JSON format in production
  format: process.env.NODE_ENV === 'production' ? prodFormat : combine(
    errors({ stack: true }),
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    devFormat
  ),
  transports: []
});

// Console transport configuration
if (process.env.NODE_ENV === 'production') {
  // Production: JSON to stdout
  logger.add(new winston.transports.Console({
    format: prodFormat
  }));
} else {
  // Development: Colorized human-readable format
  logger.add(new winston.transports.Console({
    format: combine(
      colorize(),
      errors({ stack: true }),
      timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      devFormat
    )
  }));
}

// File transports for production
if (process.env.NODE_ENV === 'production') {
  logger.add(
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
      format: prodFormat
    })
  );
  
  logger.add(
    new winston.transports.File({
      filename: 'logs/combined.log',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
      format: prodFormat
    })
  );
}

// Helper function to add correlation ID to logs
export function logWithCorrelationId(correlationId: string, fn: () => void): void {
  requestContext.run({ correlationId }, fn);
}

// Export logger instance
export { logger };