import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GET } from '../route';
import { GET as detailGET } from '../[id]/route';
import { getAuditService } from '@services/AuditService';
import { NextRequest } from 'next/server';

vi.mock('@services/AuditService');

describe('/api/audit', () => {
  let mockAuditService: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockAuditService = {
      queryAuditLogs: vi.fn(),
      getAuditLogById: vi.fn(),
      exportAuditLogs: vi.fn(),
    };
    (getAuditService as any).mockReturnValue(mockAuditService);
  });

  describe('GET /api/audit', () => {
    it('should query audit logs [REQ-011]', async () => {
      const mockLogs = {
        data: [
          {
            id: 'log-123',
            userId: 'user-123',
            username: 'testuser',
            action: 'CUSTOMER_SEARCH',
            details: { query: 'John Doe' },
            timestamp: new Date(),
            ipAddress: '192.168.1.1',
          },
        ],
        total: 1,
      };

      mockAuditService.queryAuditLogs.mockResolvedValue(mockLogs);

      const request = new NextRequest('http://localhost:3000/api/audit', {
        headers: {
          Authorization: 'Bearer token',
        },
      });

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual(mockLogs);
    });

    it('should filter by date range [REQ-011]', async () => {
      const startDate = '2024-01-01';
      const endDate = '2024-01-31';

      mockAuditService.queryAuditLogs.mockResolvedValue({ data: [], total: 0 });

      const request = new NextRequest(
        `http://localhost:3000/api/audit?startDate=${startDate}&endDate=${endDate}`,
        {
          headers: {
            Authorization: 'Bearer token',
          },
        },
      );

      await GET(request);

      expect(mockAuditService.queryAuditLogs).toHaveBeenCalledWith({
        startDate: new Date(startDate),
        endDate: new Date(endDate),
      });
    });

    it('should filter by user [REQ-011]', async () => {
      mockAuditService.queryAuditLogs.mockResolvedValue({ data: [], total: 0 });

      const request = new NextRequest(
        'http://localhost:3000/api/audit?userId=user-123',
        {
          headers: {
            Authorization: 'Bearer token',
          },
        },
      );

      await GET(request);

      expect(mockAuditService.queryAuditLogs).toHaveBeenCalledWith({
        userId: 'user-123',
      });
    });

    it('should filter by action type [REQ-011]', async () => {
      mockAuditService.queryAuditLogs.mockResolvedValue({ data: [], total: 0 });

      const request = new NextRequest(
        'http://localhost:3000/api/audit?action=CREDIT_APPLICATION_CREATE',
        {
          headers: {
            Authorization: 'Bearer token',
          },
        },
      );

      await GET(request);

      expect(mockAuditService.queryAuditLogs).toHaveBeenCalledWith({
        action: 'CREDIT_APPLICATION_CREATE',
      });
    });

    it('should require SUPERVISOR or INFORMATION role [REQ-011]', async () => {
      const request = new NextRequest('http://localhost:3000/api/audit', {
        headers: {
          Authorization: 'Bearer customer-service-token',
        },
      });

      const response = await GET(request);

      expect(response.status).toBe(403);
      const data = await response.json();
      expect(data.error).toBe('Insufficient permissions');
    });

    it('should paginate results', async () => {
      mockAuditService.queryAuditLogs.mockResolvedValue({
        data: [],
        total: 1000,
        page: 3,
        limit: 50,
      });

      const request = new NextRequest(
        'http://localhost:3000/api/audit?page=3&pageSize=50',
        {
          headers: {
            Authorization: 'Bearer token',
          },
        },
      );

      await GET(request);

      expect(mockAuditService.queryAuditLogs).toHaveBeenCalledWith({
        page: 3,
        limit: 50,
      });
    });
  });

  describe('GET /api/audit/:id', () => {
    it('should retrieve specific audit log', async () => {
      const mockLog = {
        id: 'log-123',
        userId: 'user-123',
        username: 'testuser',
        action: 'CUSTOMER_PROFILE_VIEW',
        details: {
          customerId: 'cust-123',
          customerName: 'John Doe',
        },
        timestamp: new Date(),
        ipAddress: '192.168.1.1',
        userAgent: 'Mozilla/5.0',
      };

      mockAuditService.getAuditLogById.mockResolvedValue(mockLog);

      const request = new NextRequest('http://localhost:3000/api/audit/log-123', {
        headers: {
          Authorization: 'Bearer token',
        },
      });

      const response = await detailGET(request, { params: { id: 'log-123' } });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual(mockLog);
    });

    it('should handle log not found', async () => {
      mockAuditService.getAuditLogById.mockRejectedValue(
        new Error('Audit log not found'),
      );

      const request = new NextRequest('http://localhost:3000/api/audit/invalid', {
        headers: {
          Authorization: 'Bearer token',
        },
      });

      const response = await detailGET(request, { params: { id: 'invalid' } });

      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/audit/export', () => {
    it('should export audit logs as CSV [REQ-011]', async () => {
      const mockCsv = `ID,User,Action,Timestamp
log-123,testuser,CUSTOMER_SEARCH,2024-01-01T12:00:00Z
log-124,testuser,CREDIT_APPLICATION_CREATE,2024-01-01T12:05:00Z`;

      mockAuditService.exportAuditLogs.mockResolvedValue(mockCsv);

      const request = new NextRequest(
        'http://localhost:3000/api/audit/export?format=csv',
        {
          headers: {
            Authorization: 'Bearer token',
          },
        },
      );

      const response = await GET(request);
      const data = await response.text();

      expect(response.status).toBe(200);
      expect(response.headers.get('Content-Type')).toBe('text/csv');
      expect(response.headers.get('Content-Disposition')).toContain('audit-logs');
      expect(data).toBe(mockCsv);
    });

    it('should apply filters to export', async () => {
      mockAuditService.exportAuditLogs.mockResolvedValue('');

      const request = new NextRequest(
        'http://localhost:3000/api/audit/export?format=csv&userId=user-123',
        {
          headers: {
            Authorization: 'Bearer token',
          },
        },
      );

      await GET(request);

      expect(mockAuditService.exportAuditLogs).toHaveBeenCalledWith(
        {
          userId: 'user-123',
        },
        'csv',
      );
    });
  });
});