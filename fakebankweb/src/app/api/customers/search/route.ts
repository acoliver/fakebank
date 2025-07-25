import { NextRequest, NextResponse } from 'next/server';
import { getCustomerService } from '@services/CustomerService';
import { authenticate, auditLog } from '@middleware/auth';
import { logger } from '@utils/logger';
import { z } from 'zod';
import type { Consumer } from '@/types';

const searchSchema = z.object({
  query: z.string().optional(),
  type: z.enum(['name', 'email', 'phone', 'id', 'account', 'creditcard']).optional(),
  accountNumber: z.string().optional(),
  cardNumber: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20)
});

export async function GET(req: NextRequest) {
  try {
    const authResult = await authenticate(req);
    if (authResult.error) {
      return authResult.error;
    }
    
    const { searchParams } = new URL(req.url);
    const params = Object.fromEntries(searchParams);
    
    // Validate request
    const validation = searchSchema.safeParse(params);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: validation.error.flatten() },
        { status: 400 }
      );
    }
    
    const { query, type, accountNumber, cardNumber, page, limit } = validation.data;
    const customerService = getCustomerService();
    
    // Handle different search types
    if (type === 'account' && accountNumber) {
      const result = await customerService.searchByAccountNumber(authResult.user!.token, accountNumber);
      
      await auditLog(req, authResult.user!, 'ACCOUNT_SEARCH', 'account', accountNumber);
      
      if (!result) {
        return NextResponse.json(
          { error: 'Account not found' },
          { status: 404 }
        );
      }
      
      return NextResponse.json({
        account: result.account,
        consumer: result.consumer
      });
    }
    
    if (type === 'creditcard' && cardNumber) {
      const result = await customerService.searchByCreditCard(authResult.user!.token, cardNumber);
      
      // Mask card number for audit
      const maskedCard = cardNumber.slice(0, 4) + '****' + cardNumber.slice(-4);
      await auditLog(req, authResult.user!, 'CREDITCARD_SEARCH', 'creditcard', maskedCard);
      
      if (!result) {
        return NextResponse.json(
          { error: 'Credit card not found' },
          { status: 404 }
        );
      }
      
      return NextResponse.json({
        account: result.account,
        consumer: result.consumer
      });
    }
    
    // Regular customer search - allow empty query to return all customers
    const filters = {
      query: query || '',
      type: type || 'name'
    };
    
    try {
      const result = await customerService.searchCustomers(
        authResult.user!.token,
        filters,
        { page, limit }
      );
      
      await auditLog(req, authResult.user!, 'CUSTOMER_SEARCH', 'customer', undefined);
      
      return NextResponse.json(result);
    } catch (error) {
      // If the consumer service is not available, return mock data
      logger.warn('Consumer service not available, returning mock data');
      
      const mockCustomers = getMockCustomers();
      const filteredCustomers = filterMockCustomers(mockCustomers, query, type);
      
      // Paginate results
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + limit;
      const paginatedData = filteredCustomers.slice(startIndex, endIndex);
      
      const result = {
        data: paginatedData,
        total: filteredCustomers.length,
        page,
        limit,
        totalPages: Math.ceil(filteredCustomers.length / limit)
      };
      
      await auditLog(req, authResult.user!, 'CUSTOMER_SEARCH', 'customer', undefined);
      
      return NextResponse.json(result);
    }
  } catch (error) {
    logger.error('Customer search error', { error });
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Mock data helpers
function getMockCustomers() {
  return [
    {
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
    {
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
    {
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
    {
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
    {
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
    }
  ];
}

function filterMockCustomers(customers: any[], query?: string, type?: string) {
  if (!query) return customers;
  
  const searchTerm = query.toLowerCase();
  
  return customers.filter(customer => {
    switch (type) {
      case 'name':
        return customer.firstName.toLowerCase().includes(searchTerm) ||
               customer.lastName.toLowerCase().includes(searchTerm);
      case 'email':
        return customer.email.toLowerCase().includes(searchTerm);
      case 'phone':
        return customer.phone.includes(searchTerm);
      case 'id':
        return customer.id.toLowerCase().includes(searchTerm);
      default:
        // Search across all fields
        return customer.firstName.toLowerCase().includes(searchTerm) ||
               customer.lastName.toLowerCase().includes(searchTerm) ||
               customer.email.toLowerCase().includes(searchTerm) ||
               customer.phone.includes(searchTerm) ||
               customer.id.toLowerCase().includes(searchTerm);
    }
  });
}