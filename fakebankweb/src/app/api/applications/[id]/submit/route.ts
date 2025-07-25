import { NextRequest, NextResponse } from 'next/server';
import { getApplicationService } from '@services/ApplicationService';
import { authenticate, auditLog } from '@middleware/auth';
import { logger } from '@utils/logger';

export async function POST(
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
    
    const result = await applicationService.submitApplication(
      authResult.user!.token,
      applicationId
    );
    
    await auditLog(req, authResult.user!, 'APPLICATION_SUBMIT', 'application', applicationId);
    
    return NextResponse.json(result);
  } catch (error) {
    logger.error('Submit application error', { error });
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}