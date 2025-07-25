import { NextRequest, NextResponse } from 'next/server';
import { getApplicationService } from '@services/ApplicationService';
import { authenticate, auditLog } from '@middleware/auth';
import { logger } from '@utils/logger';
import { z } from 'zod';

const createApplicationSchema = z.object({
  consumerId: z.string(),
  productType: z.enum(['PERSONAL_LOAN', 'MORTGAGE', 'AUTO_LOAN', 'CREDIT_CARD']),
  requestedAmount: z.number().positive(),
  purpose: z.string(),
  term: z.number().positive().optional()
});

const querySchema = z.object({
  status: z.enum(['DRAFT', 'PENDING', 'REVIEW', 'APPROVED', 'DECLINED', 'WITHDRAWN', 'EXPIRED']).optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20)
});

export async function POST(req: NextRequest) {
  try {
    const authResult = await authenticate(req);
    if (authResult.error) {
      return authResult.error;
    }
    
    const body = await req.json();
    
    // Validate request
    const validation = createApplicationSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: validation.error.flatten() },
        { status: 400 }
      );
    }
    
    const applicationService = getApplicationService();
    const { consumerId, productType, requestedAmount, purpose, term } = validation.data;
    const application = await applicationService.createApplication(
      authResult.user!.token,
      { consumerId, productType, requestedAmount, purpose, term }
    );
    
    await auditLog(req, authResult.user!, 'CREDIT_APPLICATION_CREATE', 'application', application.id);
    
    return NextResponse.json(application, { status: 201 });
  } catch (error) {
    logger.error('Create application error', { error });
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const authResult = await authenticate(req);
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
    
    const { status, page, limit } = validation.data;
    const applicationService = getApplicationService();
    
    let result;
    if (status) {
      result = await applicationService.getApplicationsByStatus(
        authResult.user!.token,
        status,
        { page, limit }
      );
    } else {
      result = await applicationService.getPendingApplications(
        authResult.user!.token,
        { page, limit }
      );
    }
    
    await auditLog(req, authResult.user!, 'APPLICATION_LIST_VIEW', 'application');
    
    return NextResponse.json(result);
  } catch (error) {
    logger.error('List applications error', { error });
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
// PUT method is not implemented for this route
export async function PUT() {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405 }
  );
}
