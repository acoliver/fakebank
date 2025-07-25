// Server-only database module
import { logger } from '@utils/logger';

// Type definitions for better-sqlite3
interface Database {
  pragma(str: string): void;
  exec(sql: string): void;
  prepare(sql: string): Statement;
  close(): void;
}

interface Statement {
  all(...params: any[]): any[];
  run(...params: any[]): RunResult;
}

interface RunResult {
  changes: number;
  lastInsertRowid: number | bigint;
}

let db: Database | null = null;

// Only import better-sqlite3 on the server side
async function loadDatabase(): Promise<Database> {
  if (typeof window !== 'undefined') {
    throw new Error('Database cannot be used in browser environment');
  }
  
  const Database = (await import('better-sqlite3')).default;
  const path = await import('path');
  const { getAllSchemas } = await import('./schema');
  
  const dbPath = process.env.DATABASE_URL?.replace('file:', '') || path.join(process.cwd(), 'data', 'fakebankweb.db');
  
  try {
    const database = new Database(dbPath);
    database.pragma('journal_mode = WAL');
    database.pragma('busy_timeout = 5000');
    
    // Initialize schemas
    const schemas = getAllSchemas();
    schemas.forEach(schema => {
      database.exec(schema);
    });
    
    logger.info('Database initialized successfully', { path: dbPath });
    return database;
  } catch (error) {
    logger.error('Failed to initialize database', { error });
    throw error;
  }
}

/**
 * Get or create database connection
 */
export async function getDatabase(): Promise<Database> {
  if (!db) {
    db = await loadDatabase();
  }
  return db;
}

/**
 * Close database connection
 */
export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
    logger.info('Database connection closed');
  }
}

/**
 * Run database query with proper error handling
 */
export async function runQuery<T>(
  query: string,
  params?: unknown[],
): Promise<T[]> {
  const database = await getDatabase();
  try {
    const stmt = database.prepare(query);
    return stmt.all(...(params || [])) as T[];
  } catch (error) {
    logger.error('Database query failed', { query, params, error });
    throw error;
  }
}

/**
 * Run database command (insert, update, delete)
 */
export async function runCommand(
  query: string,
  params?: unknown[],
): Promise<RunResult> {
  const database = await getDatabase();
  try {
    const stmt = database.prepare(query);
    return stmt.run(...(params || []));
  } catch (error) {
    logger.error('Database command failed', { query, params, error });
    throw error;
  }
}

// Only set up process handlers on server
if (typeof window === 'undefined') {
  process.on('exit', closeDatabase);
  process.on('SIGINT', () => {
    closeDatabase();
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    closeDatabase();
    process.exit(0);
  });
}