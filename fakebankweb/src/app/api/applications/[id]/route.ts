import { NextRequest, NextResponse } from 'next/server';
import { getApplicationService } from '@services/ApplicationService';
import { authenticate, auditLog } from '@middleware/auth';
import { logger } from '@utils/logger';
import { z } from 'zod';

const updateSchema = z.object({
  requestedAmount: z.number().positive().optional(),
  purpose: z.string().optional(),
  term: z.number().positive().optional(),
  status: z.enum(['DRAFT', 'PENDING', 'REVIEW', 'APPROVED', 'DECLINED', 'WITHDRAWN', 'EXPIRED']).optional()
});

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = await authenticate(req);
    if (authResult.error) {
      return authResult.error;
    }
    
    const applicationService = getApplicationService();
    const applicationId = params.id;
    
    const details = await applicationService.getApplicationWithDetails(
      authResult.user!.token,
      applicationId
    );
    
    await auditLog(req, authResult.user!, 'APPLICATION_VIEW', 'application', applicationId);
    
    return NextResponse.json(details);
  } catch (error) {
    logger.error('Get application error', { error });
    
    if (error instanceof Error && error.message.includes('not found')) {
      return NextResponse.json(
        { error: 'Application not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = await authenticate(req);
    if (authResult.error) {
      return authResult.error;
    }
    
    const body = await req.json();
    const validation = updateSchema.safeParse(body);
    
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: validation.error.flatten() },
        { status: 400 }
      );
    }
    
    const applicationService = getApplicationService();
    const applicationId = params.id;
    
    const updated = await applicationService.updateDraftApplication(
      authResult.user!.token,
      applicationId,
      validation.data
    );
    
    await auditLog(req, authResult.user!, 'APPLICATION_UPDATE', 'application', applicationId);
    
    return NextResponse.json(updated);
  } catch (error) {
    logger.error('Update application error', { error });
    
    if (error instanceof Error && error.message.includes('DRAFT status')) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}