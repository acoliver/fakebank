import { z } from 'zod';

const envSchema = z.object({
  // API URLs
  NEXT_PUBLIC_API_URL: z.string().url().default('http://localhost:3010'),
  SECURITY_SERVICE_URL: z.string().url().default('http://localhost:3001'),
  ACCOUNTS_SERVICE_URL: z.string().url().default('http://localhost:3002'),
  CONSUMER_SERVICE_URL: z.string().url().default('http://localhost:3000'),
  CREDITRATING_SERVICE_URL: z.string().url().default('http://localhost:3003'),
  RISKASSESSMENT_SERVICE_URL: z.string().url().default('http://localhost:3009'),
  
  // Application settings
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('3010'),
  
  // Security settings
  JWT_SECRET: z.string().min(32).default('development-secret-key-change-in-production'),
  SESSION_SECRET: z.string().min(32).default('development-session-secret-change-in-production'),
  
  // Database
  DATABASE_URL: z.string().default('file:./data/fakebankweb.db'),
  
  // Feature flags
  ENABLE_DEBUG_LOGGING: z.string().transform((val) => val === 'true').default('false'),
  ENABLE_MOCK_DATA: z.string().default('false'),
  
  // Service API Key
  SERVICE_API_KEY: z.string().default('development-api-key'),
});

export type Env = z.infer<typeof envSchema>;

function validateEnv(): Env {
  try {
    return envSchema.parse({
      NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
      SECURITY_SERVICE_URL: process.env.SECURITY_SERVICE_URL,
      ACCOUNTS_SERVICE_URL: process.env.ACCOUNTS_SERVICE_URL,
      CONSUMER_SERVICE_URL: process.env.CONSUMER_SERVICE_URL,
      CREDITRATING_SERVICE_URL: process.env.CREDITRATING_SERVICE_URL,
      RISKASSESSMENT_SERVICE_URL: process.env.RISKASSESSMENT_SERVICE_URL,
      NODE_ENV: process.env.NODE_ENV,
      PORT: process.env.PORT,
      JWT_SECRET: process.env.JWT_SECRET,
      SESSION_SECRET: process.env.SESSION_SECRET,
      DATABASE_URL: process.env.DATABASE_URL,
      ENABLE_DEBUG_LOGGING: process.env.ENABLE_DEBUG_LOGGING,
      ENABLE_MOCK_DATA: process.env.ENABLE_MOCK_DATA,
      SERVICE_API_KEY: process.env.SERVICE_API_KEY,
    });
  } catch (error) {
    console.error('Environment validation failed:');
    if (error instanceof z.ZodError) {
      console.error(JSON.stringify(error.errors, null, 2));
    }
    throw new Error('Invalid environment configuration');
  }
}

export const env = validateEnv();