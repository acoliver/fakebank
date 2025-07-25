import { NextRequest, NextResponse } from 'next/server';
import { getApplicationService } from '@services/ApplicationService';
import { RiskAssessmentClient } from '@lib/clients';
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
    
    const applicationId = params.id;
    const applicationService = getApplicationService();
    
    // Get application details
    const { application } = await applicationService.getApplicationWithDetails(
      authResult.user!.token,
      applicationId
    );
    
    // Calculate preliminary risk
    const riskClient = new RiskAssessmentClient();
    const assessment = await riskClient.calculatePreliminaryRisk(
      authResult.user!.token,
      {
        consumerId: application.consumerId,
        productType: application.productType,
        requestedAmount: application.requestedAmount,
        term: application.term
      }
    );
    
    await auditLog(req, authResult.user!, 'APPLICATION_ASSESS', 'application', applicationId);
    
    return NextResponse.json(assessment);
  } catch (error) {
    logger.error('Assess application error', { error });
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}