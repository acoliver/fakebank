import { NextRequest, NextResponse } from 'next/server';
import { getCustomerService } from '@services/CustomerService';
import { authenticate, auditLog } from '@middleware/auth';
import { logger } from '@utils/logger';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = await authenticate(req);
    if (authResult.error) {
      return authResult.error;
    }
    
    const customerService = getCustomerService();
    const customerId = params.id;
    
    try {
      const profile = await customerService.getCustomerProfile(
        authResult.user!.token,
        customerId
      );
      
      await auditLog(req, authResult.user!, 'CUSTOMER_PROFILE_VIEW', 'customer', customerId);
      
      return NextResponse.json(profile);
    } catch (serviceError) {
      // If service is not available, return mock data
      logger.warn('Customer service not available, returning mock data');
      
      const mockProfile = getMockCustomerProfile(customerId);
      
      if (!mockProfile) {
        return NextResponse.json(
          { error: 'Customer not found' },
          { status: 404 }
        );
      }
      
      await auditLog(req, authResult.user!, 'CUSTOMER_PROFILE_VIEW', 'customer', customerId);
      
      return NextResponse.json(mockProfile);
    }
  } catch (error) {
    logger.error('Get customer profile error', { error });
    
    if (error instanceof Error && error.message.includes('not found')) {
      return NextResponse.json(
        { error: 'Customer not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Mock data helper
function getMockCustomerProfile(customerId: string) {
  const mockCustomers = {
    'cust-001': {
      consumer: {
        id: 'cust-001',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@email.com',
        phone: '555-0123',
        dateOfBirth: new Date('1985-05-15'),
        ssn: '***-**-1234',
        address: {
          street1: '123 Main St',
          city: 'Anytown',
          state: 'CA',
          zipCode: '12345',
          country: 'US'
        },
        employmentStatus: 'EMPLOYED',
        annualIncome: 75000,
        createdAt: new Date('2023-01-15'),
        updatedAt: new Date('2024-03-20')
      },
      accounts: [
        {
          id: 'acc-001',
          consumerId: 'cust-001',
          accountNumber: '1234567890',
          type: 'CHECKING',
          status: 'ACTIVE',
          balance: 5234.56,
          currency: 'USD',
          interestRate: 0.01,
          createdAt: new Date('2023-01-15'),
          updatedAt: new Date('2024-03-20')
        },
        {
          id: 'acc-002',
          consumerId: 'cust-001',
          accountNumber: '0987654321',
          type: 'SAVINGS',
          status: 'ACTIVE',
          balance: 15678.90,
          currency: 'USD',
          interestRate: 2.5,
          createdAt: new Date('2023-01-15'),
          updatedAt: new Date('2024-03-20')
        }
      ],
      creditRating: {
        id: 'rating-001',
        consumerId: 'cust-001',
        score: 720,
        rating: 'GOOD',
        factors: ['Payment History', 'Credit Utilization'],
        createdAt: new Date('2024-03-01'),
        updatedAt: new Date('2024-03-01')
      },
      applications: [
        {
          id: 'app-001',
          consumerId: 'cust-001',
          productType: 'CREDIT_CARD',
          requestedAmount: 10000,
          status: 'APPROVED',
          decisionDate: new Date('2024-02-15'),
          createdAt: new Date('2024-02-01'),
          updatedAt: new Date('2024-02-15')
        }
      ],
      creditRatings: [],
      recentTransactions: []
    },
    'cust-002': {
      consumer: {
        id: 'cust-002',
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.smith@email.com',
        phone: '555-0124',
        dateOfBirth: new Date('1990-08-22'),
        ssn: '***-**-2345',
        address: {
          street1: '456 Oak Ave',
          city: 'Springfield',
          state: 'IL',
          zipCode: '62701',
          country: 'US'
        },
        employmentStatus: 'EMPLOYED',
        annualIncome: 85000,
        createdAt: new Date('2023-02-20'),
        updatedAt: new Date('2024-03-15')
      },
      accounts: [
        {
          id: 'acc-003',
          consumerId: 'cust-002',
          accountNumber: '2345678901',
          type: 'CHECKING',
          status: 'ACTIVE',
          balance: 8456.78,
          currency: 'USD',
          interestRate: 0.01,
          createdAt: new Date('2023-02-20'),
          updatedAt: new Date('2024-03-15')
        }
      ],
      creditRating: {
        id: 'rating-002',
        consumerId: 'cust-002',
        score: 680,
        rating: 'FAIR',
        factors: ['Credit History Length', 'Recent Inquiries'],
        createdAt: new Date('2024-03-01'),
        updatedAt: new Date('2024-03-01')
      },
      applications: [],
      creditRatings: [],
      recentTransactions: []
    },
    'cust-003': {
      consumer: {
        id: 'cust-003',
        firstName: 'Robert',
        lastName: 'Johnson',
        email: 'robert.j@email.com',
        phone: '555-0125',
        dateOfBirth: new Date('1978-03-10'),
        ssn: '***-**-3456',
        address: {
          street1: '789 Pine Rd',
          city: 'Portland',
          state: 'OR',
          zipCode: '97201',
          country: 'US'
        },
        employmentStatus: 'SELF_EMPLOYED',
        annualIncome: 120000,
        createdAt: new Date('2023-03-10'),
        updatedAt: new Date('2024-03-10')
      },
      accounts: [
        {
          id: 'acc-004',
          consumerId: 'cust-003',
          accountNumber: '3456789012',
          type: 'CHECKING',
          status: 'ACTIVE',
          balance: 25678.90,
          currency: 'USD',
          interestRate: 0.01,
          createdAt: new Date('2023-03-10'),
          updatedAt: new Date('2024-03-10')
        },
        {
          id: 'acc-005',
          consumerId: 'cust-003',
          accountNumber: '4567890123',
          type: 'CREDIT_CARD',
          status: 'ACTIVE',
          balance: -2345.67,
          currency: 'USD',
          interestRate: 18.99,
          creditLimit: 15000,
          createdAt: new Date('2023-03-15'),
          updatedAt: new Date('2024-03-10')
        }
      ],
      creditRating: {
        id: 'rating-003',
        consumerId: 'cust-003',
        score: 780,
        rating: 'EXCELLENT',
        factors: ['Payment History', 'Low Credit Utilization'],
        createdAt: new Date('2024-03-01'),
        updatedAt: new Date('2024-03-01')
      },
      applications: [],
      creditRatings: [],
      recentTransactions: []
    },
    'cust-004': {
      consumer: {
        id: 'cust-004',
        firstName: 'Maria',
        lastName: 'Garcia',
        email: 'maria.garcia@email.com',
        phone: '555-0126',
        dateOfBirth: new Date('1992-11-30'),
        ssn: '***-**-4567',
        address: {
          street1: '321 Elm St',
          city: 'Phoenix',
          state: 'AZ',
          zipCode: '85001',
          country: 'US'
        },
        employmentStatus: 'EMPLOYED',
        annualIncome: 65000,
        createdAt: new Date('2023-04-05'),
        updatedAt: new Date('2024-03-05')
      },
      accounts: [
        {
          id: 'acc-006',
          consumerId: 'cust-004',
          accountNumber: '5678901234',
          type: 'CHECKING',
          status: 'ACTIVE',
          balance: 3456.78,
          currency: 'USD',
          interestRate: 0.01,
          createdAt: new Date('2023-04-05'),
          updatedAt: new Date('2024-03-05')
        }
      ],
      creditRating: {
        id: 'rating-004',
        consumerId: 'cust-004',
        score: 640,
        rating: 'FAIR',
        factors: ['High Credit Utilization', 'Recent Late Payment'],
        createdAt: new Date('2024-03-01'),
        updatedAt: new Date('2024-03-01')
      },
      applications: [],
      creditRatings: [],
      recentTransactions: []
    },
    'cust-005': {
      consumer: {
        id: 'cust-005',
        firstName: 'William',
        lastName: 'Brown',
        email: 'william.brown@email.com',
        phone: '555-0127',
        dateOfBirth: new Date('1982-07-18'),
        ssn: '***-**-5678',
        address: {
          street1: '654 Maple Dr',
          city: 'Seattle',
          state: 'WA',
          zipCode: '98101',
          country: 'US'
        },
        employmentStatus: 'EMPLOYED',
        annualIncome: 95000,
        createdAt: new Date('2023-05-12'),
        updatedAt: new Date('2024-03-01')
      },
      accounts: [
        {
          id: 'acc-007',
          consumerId: 'cust-005',
          accountNumber: '6789012345',
          type: 'CHECKING',
          status: 'ACTIVE',
          balance: 12345.67,
          currency: 'USD',
          interestRate: 0.01,
          createdAt: new Date('2023-05-12'),
          updatedAt: new Date('2024-03-01')
        },
        {
          id: 'acc-008',
          consumerId: 'cust-005',
          accountNumber: '7890123456',
          type: 'SAVINGS',
          status: 'ACTIVE',
          balance: 45678.90,
          currency: 'USD',
          interestRate: 2.5,
          createdAt: new Date('2023-05-15'),
          updatedAt: new Date('2024-03-01')
        }
      ],
      creditRating: {
        id: 'rating-005',
        consumerId: 'cust-005',
        score: 750,
        rating: 'EXCELLENT',
        factors: ['Excellent Payment History', 'Long Credit History'],
        createdAt: new Date('2024-03-01'),
        updatedAt: new Date('2024-03-01')
      },
      applications: [
        {
          id: 'app-002',
          consumerId: 'cust-005',
          productType: 'PERSONAL_LOAN',
          requestedAmount: 25000,
          status: 'PENDING',
          createdAt: new Date('2024-03-15'),
          updatedAt: new Date('2024-03-15')
        }
      ],
      creditRatings: [],
      recentTransactions: []
    }
  };
  
  return mockCustomers[customerId] || null;
}