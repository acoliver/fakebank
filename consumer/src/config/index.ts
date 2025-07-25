export interface DatabaseConfig {
  type: 'sqlite';
  database: string;
  synchronize: boolean;
  logging: boolean;
}

export interface ServerConfig {
  port: number;
  host: string;
  corsOrigins: string[];
}

export interface RateLimitConfig {
  windowMs: number;
  max: number;
}

export interface EncryptionConfig {
  ssnEncryptionKey: string;
}

export interface SecurityConfig {
  securityServiceUrl: string;
}

export interface AppConfig {
  env: 'development' | 'test' | 'production';
  database: DatabaseConfig;
  server: ServerConfig;
  rateLimit: RateLimitConfig;
  encryption: EncryptionConfig;
  security: SecurityConfig;
  maxRecordsPerQuery: number;
}

export class Config {
  private static instance: AppConfig | null = null;

  public static get(): AppConfig {
    if (!this.instance) {
      this.instance = this.load();
    }
    return this.instance;
  }

  public static reset(): void {
    this.instance = null;
  }

  private static load(): AppConfig {
    const env = (process.env['NODE_ENV'] || 'development') as AppConfig['env'];
    
    return {
      env,
      database: {
        type: 'sqlite',
        database: env === 'test' ? ':memory:' : (process.env['DATABASE_PATH'] || './data/customers.db'),
        synchronize: env !== 'production',
        logging: env === 'development'
      },
      server: {
        port: parseInt(process.env['PORT'] || '3000', 10),
        host: process.env['HOST'] || '0.0.0.0',
        corsOrigins: process.env['CORS_ORIGINS']?.split(',') || ['*']
      },
      rateLimit: {
        windowMs: parseInt(process.env['RATE_LIMIT_WINDOW_MS'] || '60000', 10), // 1 minute
        max: parseInt(process.env['RATE_LIMIT_MAX'] || '100', 10) // 100 requests
      },
      encryption: {
        ssnEncryptionKey: process.env['SSN_ENCRYPTION_KEY'] || 'change-me-in-production-ssn-key'
      },
      security: {
        securityServiceUrl: process.env['SECURITY_SERVICE_URL'] || 'http://localhost:3001'
      },
      maxRecordsPerQuery: parseInt(process.env['MAX_RECORDS_PER_QUERY'] || '100', 10)
    };
  }
}