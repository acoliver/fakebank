import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.string().default('3001').transform(Number),
  JWT_SECRET: z.string().min(32).default('demo-jwt-secret-change-in-production'),
  JWT_EXPIRES_IN: z.string().default('1h'),
  DATABASE_PATH: z.string().default('./data/security.db'),
  BCRYPT_ROUNDS: z.string().default('10').transform(Number),
  RATE_LIMIT_WINDOW_MS: z.string().default('60000').transform(Number),
  RATE_LIMIT_MAX_REQUESTS: z.string().default('5').transform(Number),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info')
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
}

export const config = {
  env: parsed.data.NODE_ENV,
  port: parsed.data.PORT,
  jwt: {
    secret: parsed.data.JWT_SECRET,
    expiresIn: parsed.data.JWT_EXPIRES_IN
  },
  database: {
    path: parsed.data.DATABASE_PATH
  },
  bcrypt: {
    rounds: parsed.data.BCRYPT_ROUNDS
  },
  rateLimit: {
    windowMs: parsed.data.RATE_LIMIT_WINDOW_MS,
    max: parsed.data.RATE_LIMIT_MAX_REQUESTS
  },
  logging: {
    level: parsed.data.LOG_LEVEL
  }
} as const;

export type Config = typeof config;