import { NextRequest, NextResponse } from 'next/server';
import { getAuditService } from '@services/AuditService';
import { requireRole } from '@middleware/auth';
import { logger } from '@utils/logger';
import { z } from 'zod';

const querySchema = z.object({
  userId: z.string().optional(),
  username: z.string().optional(),
  action: z.string().optional(),
  resource: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20)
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
    
    const { userId, username, action, resource, startDate, endDate, page, limit } = validation.data;
    const auditService = getAuditService();
    
    // Build filters
    const filters: any = {};
    if (userId) filters.userId = userId;
    if (username) {
      // Need to search by username - get user ID first
      // For now, we'll use username as a filter
      filters.userId = username; // This would need proper implementation
    }
    if (action) filters.action = action;
    if (resource) filters.resource = resource;
    if (startDate) filters.dateFrom = new Date(startDate);
    if (endDate) filters.dateTo = new Date(endDate);
    
    const result = await auditService.getAuditLogs(filters, { page, limit });
    
    return NextResponse.json(result);
  } catch (error) {
    logger.error('Get audit logs error', { error });
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}