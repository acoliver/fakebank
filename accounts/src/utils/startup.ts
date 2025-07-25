import { AppDataSource } from '@config/database';
import { ConsumerService } from '@services/ConsumerService';
import { SecurityService } from '@services/SecurityService';
import { logger } from './logger';
import { env } from './environment';
import os from 'os';
import fs from 'fs/promises';
import path from 'path';

interface StartupCheckResult {
  success: boolean;
  service: string;
  message?: string;
  error?: Error;
}

interface SystemInfo {
  hostname: string;
  platform: string;
  cpus: number;
  memory: {
    total: string;
    free: string;
  };
  nodeVersion: string;
  serviceName: string;
  serviceVersion: string;
  environment: string;
  startTime: string;
}

/**
 * Retry a function with exponential backoff
 */
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  serviceName: string,
  maxAttempts: number = env.MAX_RETRY_ATTEMPTS,
  delayMs: number = env.RETRY_DELAY_MS
): Promise<T> {
  let lastError: Error | undefined;
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      logger.info(`Attempting to connect to ${serviceName}`, { attempt, maxAttempts });
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      
      if (attempt < maxAttempts) {
        const delay = delayMs * Math.pow(2, attempt - 1); // Exponential backoff
        logger.warn(`Connection to ${serviceName} failed, retrying in ${delay}ms`, {
          attempt,
          maxAttempts,
          error: lastError.message
        });
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  throw lastError || new Error(`Failed to connect to ${serviceName} after ${maxAttempts} attempts`);
}

/**
 * Check database connection
 */
async function checkDatabase(): Promise<StartupCheckResult> {
  const serviceName = 'Database';
  
  try {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    
    // Verify we can query the database
    await AppDataSource.query('SELECT 1');
    
    // Log database info
    const dbPath = path.resolve(env.DATABASE_PATH);
    logger.info('Database connection verified', {
      path: dbPath,
      driver: AppDataSource.options.type
    });
    
    return {
      success: true,
      service: serviceName,
      message: `Connected to SQLite database at ${dbPath}`
    };
  } catch (error) {
    return {
      success: false,
      service: serviceName,
      error: error instanceof Error ? error : new Error(String(error))
    };
  }
}

/**
 * Check consumer service availability
 */
async function checkConsumerService(): Promise<StartupCheckResult> {
  const serviceName = 'Consumer Service';
  
  try {
    const consumerService = new ConsumerService();
    
    await retryWithBackoff(
      () => consumerService.initialize(),
      serviceName
    );
    
    return {
      success: true,
      service: serviceName,
      message: `Connected to consumer service at ${env.CONSUMER_SERVICE_URL}`
    };
  } catch (error) {
    return {
      success: false,
      service: serviceName,
      error: error instanceof Error ? error : new Error(String(error))
    };
  }
}

/**
 * Check security service availability
 */
async function checkSecurityService(): Promise<StartupCheckResult> {
  const serviceName = 'Security Service';
  
  try {
    const securityService = new SecurityService();
    
    await retryWithBackoff(
      () => securityService.initialize(),
      serviceName
    );
    
    return {
      success: true,
      service: serviceName,
      message: `Connected to security service at ${env.SECURITY_SERVICE_URL}`
    };
  } catch (error) {
    return {
      success: false,
      service: serviceName,
      error: error instanceof Error ? error : new Error(String(error))
    };
  }
}

/**
 * Ensure required directories exist
 */
async function ensureDirectories(): Promise<StartupCheckResult> {
  const serviceName = 'Directory Setup';
  
  try {
    const directories = [
      path.dirname(env.DATABASE_PATH),
      'logs'
    ];
    
    for (const dir of directories) {
      await fs.mkdir(dir, { recursive: true });
    }
    
    return {
      success: true,
      service: serviceName,
      message: 'Required directories created/verified'
    };
  } catch (error) {
    return {
      success: false,
      service: serviceName,
      error: error instanceof Error ? error : new Error(String(error))
    };
  }
}

/**
 * Get system information for logging
 */
async function getSystemInfo(): Promise<SystemInfo> {
  const packageJson = JSON.parse(
    await fs.readFile(path.join(process.cwd(), 'package.json'), 'utf-8')
  );
  
  const totalMemory = os.totalmem();
  const freeMemory = os.freemem();
  
  return {
    hostname: os.hostname(),
    platform: os.platform(),
    cpus: os.cpus().length,
    memory: {
      total: `${Math.round(totalMemory / 1024 / 1024)}MB`,
      free: `${Math.round(freeMemory / 1024 / 1024)}MB`
    },
    nodeVersion: process.version,
    serviceName: packageJson.name || env.SERVICE_NAME,
    serviceVersion: packageJson.version || 'unknown',
    environment: env.NODE_ENV,
    startTime: new Date().toISOString()
  };
}

/**
 * Run all startup checks
 */
export async function runStartupChecks(): Promise<void> {
  logger.info('Running startup checks...');
  
  const checks: (() => Promise<StartupCheckResult>)[] = [
    ensureDirectories,
    checkDatabase,
    checkConsumerService,
    checkSecurityService
  ];
  
  const results: StartupCheckResult[] = [];
  let hasFailures = false;
  
  // Run checks sequentially
  for (const check of checks) {
    const result = await check();
    results.push(result);
    
    if (result.success) {
      logger.info(`✓ ${result.service}: ${result.message}`);
    } else {
      logger.error(`✗ ${result.service} failed`, { error: result.error });
      hasFailures = true;
      
      // For critical services, fail fast
      if (result.service === 'Database') {
        break;
      }
    }
  }
  
  // Log startup summary
  logger.info('Startup check summary', {
    total: results.length,
    successful: results.filter(r => r.success).length,
    failed: results.filter(r => !r.success).length
  });
  
  if (hasFailures) {
    const criticalFailures = results
      .filter(r => !r.success && r.service !== 'Security Service' && r.service !== 'Consumer Service')
      .map(r => r.service);
    
    const optionalFailures = results
      .filter(r => !r.success && (r.service === 'Security Service' || r.service === 'Consumer Service'))
      .map(r => r.service);
    
    if (optionalFailures.length > 0) {
      logger.warn('Optional services not available (service will run with limited functionality)', { services: optionalFailures });
    }
    
    if (criticalFailures.length > 0) {
      throw new Error(`Startup checks failed for: ${criticalFailures.join(', ')}`);
    }
  }
  
  // Log system information on successful startup
  const systemInfo = await getSystemInfo();
  logger.info('System information', systemInfo);
  
  logger.info('All startup checks passed successfully ✓');
}

/**
 * Log startup banner
 */
export function logStartupBanner(): void {
  const banner = `
╔═══════════════════════════════════════╗
║       Accounts Service Starting       ║
╠═══════════════════════════════════════╣
║ Environment: ${env.NODE_ENV.padEnd(24)} ║
║ Port: ${String(env.PORT).padEnd(31)} ║
║ Log Level: ${env.LOG_LEVEL.padEnd(26)} ║
╚═══════════════════════════════════════╝
`;
  
  logger.info(banner);
}