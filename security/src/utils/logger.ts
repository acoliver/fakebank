import winston from 'winston';
import { config } from '@config/index.js';

const { combine, timestamp, errors, json, simple, colorize } = winston.format;

const createLogger = (): winston.Logger => {
  const isDevelopment = config.env === 'development';
  
  const formats = [
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    errors({ stack: true })
  ];

  if (isDevelopment) {
    formats.push(colorize(), simple());
  } else {
    formats.push(json());
  }

  return winston.createLogger({
    level: config.logging.level,
    format: combine(...formats),
    transports: [
      new winston.transports.Console({
        stderrLevels: ['error']
      })
    ],
    exitOnError: false
  });
};

export const logger = createLogger();

export const sanitizeLogData = (data: unknown): unknown => {
  if (typeof data !== 'object' || data === null) {
    return data;
  }

  const sanitized = { ...data } as Record<string, unknown>;
  const sensitiveKeys = ['password', 'passwordHash', 'token', 'authorization', 'jwt', 'secret'];

  for (const key in sanitized) {
    if (sensitiveKeys.some(sensitive => key.toLowerCase().includes(sensitive))) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
      sanitized[key] = sanitizeLogData(sanitized[key]);
    }
  }

  return sanitized;
};