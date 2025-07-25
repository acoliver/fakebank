import { BaseError } from '@utils/errors';
import { logger } from '@utils/logger';
import { getDatabase, runQuery, runCommand } from '@/db';
import type { AuditLog, PaginatedResponse, PaginationParams } from '@/types';
import { v4 as uuidv4 } from 'uuid';

/**
 * Service for audit logging and activity tracking
 */
export class AuditService {
  /**
   * Log an audit event
   */
  async logEvent(event: {
    userId: string;
    username: string;
    action: string;
    resource: string;
    resourceId?: string;
    details?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<void> {
    try {
      // Check if we're using mock data or if DB is unavailable
      const mockEnabled = process.env.ENABLE_MOCK_DATA === 'true';
      
      if (mockEnabled) {
        // Just log to console in mock mode
        logger.info('Mock audit event', {
          userId: event.userId,
          username: event.username,
          action: event.action,
          resource: event.resource,
          resourceId: event.resourceId,
          timestamp: new Date().toISOString()
        });
        return;
      }
      
      const id = uuidv4();
      const detailsJson = event.details ? JSON.stringify(event.details) : null;
      
      await runCommand(
        `INSERT INTO audit_logs (
          id, user_id, username, action, resource, resource_id, 
          details, ip_address, user_agent, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
        [
          id,
          event.userId,
          event.username,
          event.action,
          event.resource,
          event.resourceId || null,
          detailsJson,
          event.ipAddress || null,
          event.userAgent || null
        ]
      );
      
      logger.debug('Audit event logged', { id, action: event.action, resource: event.resource });
    } catch (error) {
      logger.error('Failed to log audit event', { error, event });
      // Don't throw - audit logging should not break the application
    }
  }

  /**
   * Log authentication event
   */
  async logAuthEvent(event: {
    userId?: string;
    username: string;
    action: 'login' | 'logout' | 'login_failed' | 'token_refresh';
    success: boolean;
    ipAddress?: string;
    userAgent?: string;
    details?: Record<string, unknown>;
  }): Promise<void> {
    await this.logEvent({
      userId: event.userId || 'system',
      username: event.username,
      action: `AUTH_${event.action.toUpperCase()}`,
      resource: 'authentication',
      details: {
        ...event.details,
        success: event.success
      },
      ipAddress: event.ipAddress,
      userAgent: event.userAgent
    });
  }

  /**
   * Log data access event
   */
  async logDataAccess(event: {
    userId: string;
    username: string;
    resource: 'customer' | 'account' | 'application' | 'credit_rating';
    resourceId: string;
    action: 'view' | 'search' | 'export';
    ipAddress?: string;
    userAgent?: string;
  }): Promise<void> {
    await this.logEvent({
      userId: event.userId,
      username: event.username,
      action: `${event.resource.toUpperCase()}_${event.action.toUpperCase()}`,
      resource: event.resource,
      resourceId: event.resourceId,
      ipAddress: event.ipAddress,
      userAgent: event.userAgent
    });
  }

  /**
   * Log data modification event
   */
  async logDataModification(event: {
    userId: string;
    username: string;
    resource: string;
    resourceId: string;
    action: 'create' | 'update' | 'delete';
    changes?: Record<string, { old: unknown; new: unknown }>;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<void> {
    await this.logEvent({
      userId: event.userId,
      username: event.username,
      action: `${event.resource.toUpperCase()}_${event.action.toUpperCase()}`,
      resource: event.resource,
      resourceId: event.resourceId,
      details: event.changes ? { changes: event.changes } : undefined,
      ipAddress: event.ipAddress,
      userAgent: event.userAgent
    });
  }

  /**
   * Get audit logs with filters
   */
  async getAuditLogs(
    filters: {
      userId?: string;
      action?: string;
      resource?: string;
      dateFrom?: Date;
      dateTo?: Date;
    },
    pagination?: PaginationParams
  ): Promise<PaginatedResponse<AuditLog>> {
    try {
      const page = pagination?.page || 1;
      const pageSize = pagination?.pageSize || 20;
      const offset = (page - 1) * pageSize;
      
      // Build WHERE clause
      const conditions: string[] = [];
      const params: any[] = [];
      
      if (filters.userId) {
        conditions.push('user_id = ?');
        params.push(filters.userId);
      }
      if (filters.action) {
        conditions.push('action = ?');
        params.push(filters.action);
      }
      if (filters.resource) {
        conditions.push('resource = ?');
        params.push(filters.resource);
      }
      if (filters.dateFrom) {
        conditions.push('timestamp >= ?');
        params.push(filters.dateFrom.toISOString());
      }
      if (filters.dateTo) {
        conditions.push('timestamp <= ?');
        params.push(filters.dateTo.toISOString());
      }
      
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      
      // Get total count
      const countResult = await runQuery<{ count: number }>(
        `SELECT COUNT(*) as count FROM audit_logs ${whereClause}`,
        params
      );
      const total = countResult[0]?.count || 0;
      
      // Get paginated results
      const logs = await runQuery<any>(
        `SELECT * FROM audit_logs ${whereClause} 
         ORDER BY timestamp DESC 
         LIMIT ? OFFSET ?`,
        [...params, pageSize, offset]
      );
      
      return {
        data: logs.map(log => ({
          id: log.id,
          userId: log.user_id,
          username: log.username,
          action: log.action,
          resource: log.resource,
          resourceId: log.resource_id,
          details: log.details ? JSON.parse(log.details) : undefined,
          ipAddress: log.ip_address,
          userAgent: log.user_agent,
          timestamp: new Date(log.timestamp)
        })),
        total,
        page,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize)
      };
    } catch (error) {
      logger.error('Failed to get audit logs', { error, filters });
      throw new BaseError('Failed to get audit logs', 'GET_AUDIT_LOGS_FAILED', 500, error as Error);
    }
  }

  /**
   * Get user activity summary
   */
  async getUserActivity(
    userId: string,
    timeframe?: { from: Date; to: Date }
  ): Promise<{
    totalActions: number;
    actionsByType: Record<string, number>;
    recentActivity: AuditLog[];
    lastLogin?: Date;
  }> {
    try {
      const filters: any = { userId };
      if (timeframe) {
        filters.dateFrom = timeframe.from;
        filters.dateTo = timeframe.to;
      }
      
      // Get all user activity
      const allActivity = await this.getAuditLogs(filters, { page: 1, limit: 1000 });
      
      // Count actions by type
      const actionsByType: Record<string, number> = {};
      allActivity.data.forEach(log => {
        actionsByType[log.action] = (actionsByType[log.action] || 0) + 1;
      });
      
      // Get recent activity (last 10)
      const recentActivity = allActivity.data.slice(0, 10);
      
      // Find last login
      const lastLoginLog = allActivity.data.find(log => log.action === 'AUTH_LOGIN');
      const lastLogin = lastLoginLog ? lastLoginLog.timestamp : undefined;
      
      return {
        totalActions: allActivity.total,
        actionsByType,
        recentActivity,
        lastLogin
      };
    } catch (error) {
      logger.error('Failed to get user activity', { error, userId });
      return {
        totalActions: 0,
        actionsByType: {},
        recentActivity: []
      };
    }
  }

  /**
   * Get security events
   */
  async getSecurityEvents(
    filters: {
      severity?: 'low' | 'medium' | 'high';
      dateFrom?: Date;
      dateTo?: Date;
    },
    pagination?: PaginationParams
  ): Promise<PaginatedResponse<{
    id: string;
    timestamp: Date;
    event: string;
    severity: string;
    userId?: string;
    details: Record<string, unknown>;
  }>> {
    try {
      // Get auth-related events
      const authFilters: any = {
        action: 'AUTH_LOGIN_FAILED',
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo
      };
      
      const logs = await this.getAuditLogs(authFilters, pagination);
      
      // Map to security events
      const events = logs.data.map(log => {
        let severity: 'low' | 'medium' | 'high' = 'low';
        
        if (log.action === 'AUTH_LOGIN_FAILED') {
          severity = 'medium';
        }
        if (log.action.includes('DELETE') || log.action.includes('REVOKE')) {
          severity = 'high';
        }
        
        return {
          id: log.id,
          timestamp: log.timestamp,
          event: log.action,
          severity,
          userId: log.userId !== 'system' ? log.userId : undefined,
          details: log.details || {}
        };
      });
      
      // Filter by severity if specified
      const filteredEvents = filters.severity
        ? events.filter(e => e.severity === filters.severity)
        : events;
      
      return {
        data: filteredEvents,
        total: filteredEvents.length,
        page: logs.page,
        limit: logs.pageSize,
        totalPages: logs.totalPages
      };
    } catch (error) {
      logger.error('Failed to get security events', { error, filters });
      return {
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0
      };
    }
  }

  /**
   * Export audit logs
   */
  async exportAuditLogs(
    filters: {
      userId?: string;
      action?: string;
      resource?: string;
      dateFrom?: Date;
      dateTo?: Date;
    },
    format: 'csv' | 'json'
  ): Promise<string> {
    try {
      // Get all logs matching filters
      const logs = await this.getAuditLogs(filters, { page: 1, limit: 10000 });
      
      if (format === 'json') {
        return JSON.stringify(logs.data, null, 2);
      }
      
      // CSV format
      const headers = ['ID', 'User ID', 'Username', 'Action', 'Resource', 'Resource ID', 'IP Address', 'Timestamp'];
      const rows = [headers.join(',')];
      
      logs.data.forEach(log => {
        const row = [
          log.id,
          log.userId,
          log.username,
          log.action,
          log.resource,
          log.resourceId || '',
          log.ipAddress || '',
          log.timestamp.toISOString()
        ];
        rows.push(row.map(val => `"${val}"`).join(','));
      });
      
      return rows.join('\n');
    } catch (error) {
      logger.error('Failed to export audit logs', { error, filters });
      throw new BaseError('Failed to export audit logs', 'EXPORT_AUDIT_LOGS_FAILED', 500, error as Error);
    }
  }

  /**
   * Clean up old audit logs
   */
  async cleanupOldLogs(retentionDays: number): Promise<number> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
      
      const result = await runCommand(
        'DELETE FROM audit_logs WHERE timestamp < ?',
        [cutoffDate.toISOString()]
      );
      
      logger.info('Cleaned up old audit logs', { 
        deletedCount: result.changes, 
        retentionDays,
        cutoffDate 
      });
      
      return result.changes;
    } catch (error) {
      logger.error('Failed to cleanup old logs', { error, retentionDays });
      return 0;
    }
  }

  /**
   * Get audit statistics
   */
  async getAuditStats(timeframe?: { from: Date; to: Date }): Promise<{
    totalEvents: number;
    uniqueUsers: number;
    eventsByAction: Record<string, number>;
    eventsByResource: Record<string, number>;
    peakActivityHour: number;
  }> {
    try {
      const conditions: string[] = [];
      const params: any[] = [];
      
      if (timeframe) {
        conditions.push('timestamp >= ?');
        params.push(timeframe.from.toISOString());
        conditions.push('timestamp <= ?');
        params.push(timeframe.to.toISOString());
      }
      
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      
      // Get total events
      const totalResult = await runQuery<{ count: number }>(
        `SELECT COUNT(*) as count FROM audit_logs ${whereClause}`,
        params
      );
      const totalEvents = totalResult[0]?.count || 0;
      
      // Get unique users
      const usersResult = await runQuery<{ count: number }>(
        `SELECT COUNT(DISTINCT user_id) as count FROM audit_logs ${whereClause}`,
        params
      );
      const uniqueUsers = usersResult[0]?.count || 0;
      
      // Get events by action
      const actionResults = await runQuery<{ action: string; count: number }>(
        `SELECT action, COUNT(*) as count FROM audit_logs ${whereClause} 
         GROUP BY action`,
        params
      );
      const eventsByAction: Record<string, number> = {};
      actionResults.forEach(row => {
        eventsByAction[row.action] = row.count;
      });
      
      // Get events by resource
      const resourceResults = await runQuery<{ resource: string; count: number }>(
        `SELECT resource, COUNT(*) as count FROM audit_logs ${whereClause} 
         GROUP BY resource`,
        params
      );
      const eventsByResource: Record<string, number> = {};
      resourceResults.forEach(row => {
        eventsByResource[row.resource] = row.count;
      });
      
      // Get peak activity hour
      const hourResults = await runQuery<{ hour: number; count: number }>(
        `SELECT strftime('%H', timestamp) as hour, COUNT(*) as count 
         FROM audit_logs ${whereClause} 
         GROUP BY hour 
         ORDER BY count DESC 
         LIMIT 1`,
        params
      );
      const peakActivityHour = hourResults[0]?.hour ? parseInt(String(hourResults[0].hour)) : 0;
      
      return {
        totalEvents,
        uniqueUsers,
        eventsByAction,
        eventsByResource,
        peakActivityHour
      };
    } catch (error) {
      logger.error('Failed to get audit stats', { error, timeframe });
      return {
        totalEvents: 0,
        uniqueUsers: 0,
        eventsByAction: {},
        eventsByResource: {},
        peakActivityHour: 0
      };
    }
  }
}

// Singleton instance
let auditServiceInstance: AuditService | null = null;

export function getAuditService(): AuditService {
  if (!auditServiceInstance) {
    auditServiceInstance = new AuditService();
  }
  return auditServiceInstance;
}