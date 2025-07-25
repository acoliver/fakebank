import { NextRequest, NextResponse } from 'next/server';
import { getAuditService } from '@services/AuditService';
import { requireRole } from '@middleware/auth';
import { logger } from '@utils/logger';
import { z } from 'zod';

const querySchema = z.object({
  format: z.enum(['csv', 'json']).default('csv'),
  userId: z.string().optional(),
  action: z.string().optional(),
  resource: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional()
});

export async function GET(req: NextRequest) {
  try {
    // Require SUPERVISOR or INFORMATION role
    const authResult = await requireRole('SUPERVISOR', 'INFORMATION')(req);
    if (authResult.error) {
      return authResult.error;
    }
    
    const { searchParams } = new URL(req.url);
    const params = Object.fromEntries(searchParams);
    
    // Validate request
    const validation = querySchema.safeParse(params);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: validation.error.flatten() },
        { status: 400 }
      );
    }
    
    const { format, userId, action, resource, startDate, endDate } = validation.data;
    const auditService = getAuditService();
    
    // Build filters
    const filters: any = {};
    if (userId) filters.userId = userId;
    if (action) filters.action = action;
    if (resource) filters.resource = resource;
    if (startDate) filters.dateFrom = new Date(startDate);
    if (endDate) filters.dateTo = new Date(endDate);
    
    const data = await auditService.exportAuditLogs(filters, format);
    
    // Set appropriate headers
    const headers: HeadersInit = {
      'Content-Disposition': `attachment; filename=audit-logs-${new Date().toISOString().split('T')[0]}.${format}`
    };
    
    if (format === 'csv') {
      headers['Content-Type'] = 'text/csv';
    } else {
      headers['Content-Type'] = 'application/json';
    }
    
    return new NextResponse(data, { headers });
  } catch (error) {
    logger.error('Export audit logs error', { error });
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}