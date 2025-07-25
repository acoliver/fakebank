import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AuditService, getAuditService } from '../AuditService';
import * as db from '@/db';

vi.mock('@/db');

describe('AuditService', () => {
  let auditService: AuditService;
  let mockRunCommand: any;
  let mockRunQuery: any;

  beforeEach(() => {
    vi.clearAllMocks();
    
    mockRunCommand = vi.fn();
    mockRunQuery = vi.fn();
    
    (db.runCommand as any) = mockRunCommand;
    (db.runQuery as any) = mockRunQuery;
    
    auditService = new AuditService();
  });

  describe('logEvent', () => {
    it('should log audit events for all operations [REQ-006]', async () => {
      const event = {
        userId: 'user-123',
        username: 'testuser',
        action: 'VIEW_CUSTOMER',
        resource: 'customer',
        resourceId: 'cust-123',
        details: { viewType: 'full_profile' },
        ipAddress: '192.168.1.1',
        userAgent: 'Mozilla/5.0',
      };

      mockRunCommand.mockResolvedValue({ changes: 1 });

      await auditService.logEvent(event);

      expect(mockRunCommand).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO audit_logs'),
        expect.arrayContaining([
          expect.any(String), // id
          event.userId,
          event.username,
          event.action,
          event.resource,
          event.resourceId,
          JSON.stringify(event.details),
          event.ipAddress,
          event.userAgent,
        ])
      );
    });
  });

  describe('logAuthEvent', () => {
    it('should log authentication events [REQ-001, REQ-006]', async () => {
      const authEvent = {
        username: 'testuser',
        action: 'login' as const,
        success: true,
        ipAddress: '192.168.1.1',
        userAgent: 'Mozilla/5.0',
      };

      mockRunCommand.mockResolvedValue({ changes: 1 });

      await auditService.logAuthEvent(authEvent);

      expect(mockRunCommand).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO audit_logs'),
        expect.any(Array)
      );
    });

    it('should log failed login attempts', async () => {
      const failedLogin = {
        username: 'testuser',
        action: 'login_failed' as const,
        success: false,
        ipAddress: '192.168.1.1',
        details: { reason: 'Invalid password' },
      };

      mockRunCommand.mockResolvedValue({ changes: 1 });

      await auditService.logAuthEvent(failedLogin);

      expect(mockRunCommand).toHaveBeenCalled();
    });
  });

  describe('logDataAccess', () => {
    it('should log data access events [REQ-006]', async () => {
      const accessEvent = {
        userId: 'user-123',
        username: 'testuser',
        resource: 'customer' as const,
        resourceId: 'cust-123',
        action: 'view' as const,
        ipAddress: '192.168.1.1',
      };

      mockRunCommand.mockResolvedValue({ changes: 1 });

      await auditService.logDataAccess(accessEvent);

      expect(mockRunCommand).toHaveBeenCalled();
    });
  });

  describe('logDataModification', () => {
    it('should log data modification with changes [REQ-006]', async () => {
      const modificationEvent = {
        userId: 'user-123',
        username: 'testuser',
        resource: 'customer',
        resourceId: 'cust-123',
        action: 'update' as const,
        changes: {
          email: {
            old: 'old@email.com',
            new: 'new@email.com',
          },
          phone: {
            old: '+1234567890',
            new: '+0987654321',
          },
        },
      };

      mockRunCommand.mockResolvedValue({ changes: 1 });

      await auditService.logDataModification(modificationEvent);

      expect(mockRunCommand).toHaveBeenCalledWith(
        expect.any(String),
        expect.arrayContaining([
          expect.any(String),
          modificationEvent.userId,
          modificationEvent.username,
          modificationEvent.action,
          modificationEvent.resource,
          modificationEvent.resourceId,
          JSON.stringify(modificationEvent.changes),
        ])
      );
    });
  });

  describe('getAuditLogs', () => {
    it('should retrieve audit logs with filters', async () => {
      const mockLogs = [
        {
          id: 'log-1',
          userId: 'user-123',
          action: 'VIEW_CUSTOMER',
          resource: 'customer',
          timestamp: new Date(),
        },
      ];

      mockRunQuery.mockResolvedValue(mockLogs);

      const result = await auditService.getAuditLogs({
        userId: 'user-123',
        dateFrom: new Date('2024-01-01'),
        dateTo: new Date('2024-01-31'),
      });

      expect(result.data).toEqual(mockLogs);
      expect(mockRunQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        expect.any(Array)
      );
    });
  });

  describe('getSecurityEvents', () => {
    it('should retrieve security events', async () => {
      const mockEvents = [
        {
          id: 'event-1',
          timestamp: new Date(),
          event: 'MULTIPLE_FAILED_LOGINS',
          severity: 'high',
          userId: 'user-123',
          details: { attempts: 5 },
        },
      ];

      mockRunQuery.mockResolvedValue(mockEvents);

      const result = await auditService.getSecurityEvents({
        severity: 'high',
      });

      expect(result.data).toEqual(mockEvents);
    });
  });

  describe('exportAuditLogs', () => {
    it('should export audit logs in CSV format', async () => {
      const mockLogs = [
        {
          id: 'log-1',
          userId: 'user-123',
          username: 'testuser',
          action: 'VIEW_CUSTOMER',
          resource: 'customer',
          timestamp: new Date(),
        },
      ];

      mockRunQuery.mockResolvedValue(mockLogs);

      const result = await auditService.exportAuditLogs({}, 'csv');

      expect(result).toContain('userId,username,action,resource');
      expect(result).toContain('user-123,testuser,VIEW_CUSTOMER,customer');
    });

    it('should export audit logs in JSON format', async () => {
      const mockLogs = [{
        id: 'log-1',
        userId: 'user-123',
        action: 'VIEW_CUSTOMER',
      }];

      mockRunQuery.mockResolvedValue(mockLogs);

      const result = await auditService.exportAuditLogs({}, 'json');

      expect(JSON.parse(result)).toEqual(mockLogs);
    });
  });

  describe('getAuditStats', () => {
    it('should return audit statistics', async () => {
      const mockStats = [{
        totalEvents: 10000,
        uniqueUsers: 50,
        eventsByAction: { VIEW_CUSTOMER: 5000, UPDATE_CUSTOMER: 2000 },
        eventsByResource: { customer: 7000, account: 3000 },
        peakActivityHour: 14,
      }];

      mockRunQuery.mockResolvedValue(mockStats);

      const result = await auditService.getAuditStats();

      expect(result.totalEvents).toBe(10000);
      expect(result.uniqueUsers).toBe(50);
    });
  });

  describe('singleton pattern', () => {
    it('should return same instance', () => {
      const instance1 = getAuditService();
      const instance2 = getAuditService();

      expect(instance1).toBe(instance2);
    });
  });
});