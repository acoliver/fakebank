import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { mockConsumers, getConsumerById, searchConsumersByName } from '../fixtures/consumers';

export const mockSecurityServiceUrl = 'http://localhost:3001';
export const mockConsumerServiceUrl = 'http://localhost:3000';

export const handlers = [
  // Security service endpoints
  // Security client uses /auth/verify endpoint
  http.post(`${mockSecurityServiceUrl}/auth/verify`, async ({ request }) => {
    const body = await request.json() as { token: string };
    const token = body.token;
    
    if (token.startsWith('valid_')) {
      const role = token.split('_')[1] || 'CUSTOMER_SERVICE';
      return HttpResponse.json({
        valid: true,
        user: {
          id: 'user123',
          username: 'testuser',
          role: role as any,
          isActive: true,
        }
      });
    }
    
    return HttpResponse.json({
      valid: false,
      error: 'Invalid token'
    });
  }),
  
  // Keep the old endpoint for backward compatibility
  http.post(`${mockSecurityServiceUrl}/api/v1/auth/validate`, async ({ request }) => {
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return HttpResponse.json(
        { error: 'No token provided' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    
    // Mock token validation - accept any token starting with 'valid_'
    if (token.startsWith('valid_')) {
      // Extract role name after 'valid_'
      const role = token.substring(6) || 'CUSTOMER_SERVICE';
      
      return HttpResponse.json({
        valid: true,
        payload: {
          sub: 'user123',
          username: 'testuser',
          roles: [role],
          iat: Math.floor(Date.now() / 1000) - 3600,
          exp: Math.floor(Date.now() / 1000) + 3600,
        },
      });
    }

    return HttpResponse.json(
      { valid: false, error: 'Invalid token' },
      { status: 401 }
    );
  }),

  http.get(`${mockSecurityServiceUrl}/api/v1/health`, () => {
    return HttpResponse.json({ 
      status: 'healthy', 
      timestamp: new Date().toISOString() 
    });
  }),

  // Consumer service endpoints
  http.get(`${mockConsumerServiceUrl}/api/v1/consumers/:consumerId`, ({ params }) => {
    const { consumerId } = params;
    const consumer = getConsumerById(consumerId as string);
    
    if (!consumer) {
      return HttpResponse.json(
        { error: 'Consumer not found' },
        { status: 404 }
      );
    }

    return HttpResponse.json(consumer);
  }),

  http.get(`${mockConsumerServiceUrl}/api/v1/consumers/search`, ({ request }) => {
    const url = new URL(request.url);
    const name = url.searchParams.get('name');
    
    if (!name) {
      return HttpResponse.json(
        { error: 'Name parameter required' },
        { status: 400 }
      );
    }

    const consumers = searchConsumersByName(name);
    return HttpResponse.json({ data: consumers });
  }),

  http.get(`${mockConsumerServiceUrl}/api/v1/health`, () => {
    return HttpResponse.json({ 
      status: 'healthy', 
      timestamp: new Date().toISOString() 
    });
  }),
];

export const server = setupServer(...handlers);

// Service availability control for testing
export function makeConsumerServiceUnavailable(): void {
  server.use(
    http.get(`${mockConsumerServiceUrl}/api/v1/health`, () => {
      return new HttpResponse(null, { status: 503 });
    })
  );
}

export function makeSecurityServiceUnavailable(): void {
  server.use(
    http.get(`${mockSecurityServiceUrl}/api/v1/health`, () => {
      return new HttpResponse(null, { status: 503 });
    })
  );
}

export function restoreServices(): void {
  server.resetHandlers();
}