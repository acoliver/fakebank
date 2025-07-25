import { NextRequest, NextResponse } from 'next/server';
import { getAuditService } from '@services/AuditService';
import { requireRole } from '@middleware/auth';
import { logger } from '@utils/logger';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Require SUPERVISOR or INFORMATION role
    const authResult = await requireRole('SUPERVISOR', 'INFORMATION')(req);
    if (authResult.error) {
      return authResult.error;
    }
    
    const auditId = params.id;
    const auditService = getAuditService();
    
    // Get specific audit log by filtering
    const result = await auditService.getAuditLogs(
      { /* no filters */ },
      { page: 1, limit: 1000 }
    );
    
    const log = result.data.find(l => l.id === auditId);
    
    if (!log) {
      return NextResponse.json(
        { error: 'Audit log not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(log);
  } catch (error) {
    logger.error('Get audit log error', { error });
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}