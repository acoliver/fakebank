import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GET, POST } from '../route';
import { GET as detailGET, PUT } from '../[id]/route';
import { POST as submitPOST } from '../[id]/submit/route';
import { POST as assessPOST } from '../[id]/assess/route';
import { getApplicationService } from '@services/ApplicationService';
import { NextRequest } from 'next/server';

vi.mock('@services/ApplicationService');

describe('/api/applications', () => {
  let mockApplicationService: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockApplicationService = {
      createApplication: vi.fn(),
      updateApplication: vi.fn(),
      submitForAssessment: vi.fn(),
      getApplication: vi.fn(),
      listApplications: vi.fn(),
      performRiskAssessment: vi.fn(),
    };
    (getApplicationService as any).mockReturnValue(mockApplicationService);
  });

  describe('POST /api/applications', () => {
    it('should create new credit application [REQ-004]', async () => {
      const mockApplication = {
        id: 'app-123',
        consumerId: 'cust-123',
        productType: 'PERSONAL_LOAN',
        requestedAmount: 25000,
        purpose: 'Debt consolidation',
        status: 'DRAFT',
        createdAt: new Date(),
      };

      mockApplicationService.createApplication.mockResolvedValue(mockApplication);

      const request = new NextRequest('http://localhost:3000/api/applications', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token',
        },
        body: JSON.stringify({
          consumerId: 'cust-123',
          productType: 'PERSONAL_LOAN',
          requestedAmount: 25000,
          purpose: 'Debt consolidation',
          term: 60,
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data).toEqual(mockApplication);
    });

    it('should validate required fields', async () => {
      const request = new NextRequest('http://localhost:3000/api/applications', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token',
        },
        body: JSON.stringify({
          consumerId: 'cust-123',
          // Missing required fields
        }),
      });

      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain('validation');
    });

    it('should support all product types [REQ-004]', async () => {
      const productTypes = ['PERSONAL_LOAN', 'MORTGAGE', 'AUTO_LOAN', 'CREDIT_CARD'];

      for (const productType of productTypes) {
        mockApplicationService.createApplication.mockResolvedValue({
          id: 'app-123',
          productType,
        });

        const request = new NextRequest('http://localhost:3000/api/applications', {
          method: 'POST',
          headers: {
            Authorization: 'Bearer token',
          },
          body: JSON.stringify({
            consumerId: 'cust-123',
            productType,
            requestedAmount: 10000,
          }),
        });

        const response = await POST(request);
        expect(response.status).toBe(201);
      }
    });
  });

  describe('PUT /api/applications/:id', () => {
    it('should update draft application', async () => {
      const mockUpdated = {
        id: 'app-123',
        requestedAmount: 30000,
        status: 'DRAFT',
      };

      mockApplicationService.updateApplication.mockResolvedValue(mockUpdated);

      const request = new NextRequest('http://localhost:3000/api/applications/app-123', {
        method: 'PUT',
        headers: {
          Authorization: 'Bearer token',
        },
        body: JSON.stringify({
          requestedAmount: 30000,
        }),
      });

      const response = await PUT(request, { params: { id: 'app-123' } });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual(mockUpdated);
    });

    it('should not update submitted applications', async () => {
      mockApplicationService.updateApplication.mockRejectedValue(
        new Error('Cannot update submitted application'),
      );

      const request = new NextRequest('http://localhost:3000/api/applications/app-123', {
        method: 'PUT',
        headers: {
          Authorization: 'Bearer token',
        },
        body: JSON.stringify({
          requestedAmount: 30000,
        }),
      });

      const response = await PUT(request, { params: { id: 'app-123' } });

      expect(response.status).toBe(400);
    });
  });

  describe('POST /api/applications/:id/submit', () => {
    it('should submit application for assessment [REQ-005]', async () => {
      const mockAssessment = {
        applicationId: 'app-123',
        riskScore: 3.2,
        recommendation: 'APPROVE',
        requiredDocuments: ['Income proof', 'ID'],
      };

      mockApplicationService.submitForAssessment.mockResolvedValue(mockAssessment);

      const request = new NextRequest(
        'http://localhost:3000/api/applications/app-123/submit',
        {
          method: 'POST',
          headers: {
            Authorization: 'Bearer token',
          },
        },
      );

      const response = await submitPOST(request, { params: { id: 'app-123' } });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual(mockAssessment);
    });
  });

  describe('POST /api/applications/:id/assess', () => {
    it('should perform preliminary risk assessment [REQ-005]', async () => {
      const mockAssessment = {
        estimatedRiskLevel: 'MEDIUM',
        factors: ['Income ratio', 'Credit history'],
        requiredDocuments: ['Bank statements'],
      };

      mockApplicationService.performRiskAssessment.mockResolvedValue(mockAssessment);

      const request = new NextRequest(
        'http://localhost:3000/api/applications/app-123/assess',
        {
          method: 'POST',
          headers: {
            Authorization: 'Bearer token',
          },
        },
      );

      const response = await assessPOST(request, { params: { id: 'app-123' } });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual(mockAssessment);
    });
  });

  describe('GET /api/applications', () => {
    it('should list applications with filters', async () => {
      const mockApplications = {
        data: [
          {
            id: 'app-123',
            consumerId: 'cust-123',
            productType: 'PERSONAL_LOAN',
            status: 'PENDING',
          },
        ],
        total: 1,
      };

      mockApplicationService.listApplications.mockResolvedValue(mockApplications);

      const request = new NextRequest(
        'http://localhost:3000/api/applications?status=PENDING',
        {
          headers: {
            Authorization: 'Bearer token',
          },
        },
      );

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual(mockApplications);
      expect(mockApplicationService.listApplications).toHaveBeenCalledWith({
        status: 'PENDING',
      });
    });

    it('should paginate results', async () => {
      mockApplicationService.listApplications.mockResolvedValue({
        data: [],
        total: 100,
        page: 2,
        limit: 20,
      });

      const request = new NextRequest(
        'http://localhost:3000/api/applications?page=2&pageSize=20',
        {
          headers: {
            Authorization: 'Bearer token',
          },
        },
      );

      const response = await GET(request);

      expect(response.status).toBe(200);
      expect(mockApplicationService.listApplications).toHaveBeenCalledWith({
        page: 2,
        limit: 20,
      });
    });
  });

  describe('GET /api/applications/:id', () => {
    it('should retrieve application details', async () => {
      const mockApplication = {
        id: 'app-123',
        consumerId: 'cust-123',
        productType: 'MORTGAGE',
        requestedAmount: 300000,
        propertyValue: 400000,
        status: 'APPROVED',
        riskAssessment: {
          score: 2.1,
          recommendation: 'APPROVE',
        },
      };

      mockApplicationService.getApplication.mockResolvedValue(mockApplication);

      const request = new NextRequest('http://localhost:3000/api/applications/app-123', {
        headers: {
          Authorization: 'Bearer token',
        },
      });

      const response = await detailGET(request, { params: { id: 'app-123' } });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual(mockApplication);
    });

    it('should handle application not found', async () => {
      mockApplicationService.getApplication.mockRejectedValue(
        new Error('Application not found'),
      );

      const request = new NextRequest('http://localhost:3000/api/applications/invalid', {
        headers: {
          Authorization: 'Bearer token',
        },
      });

      const response = await detailGET(request, { params: { id: 'invalid' } });

      expect(response.status).toBe(404);
    });
  });
});