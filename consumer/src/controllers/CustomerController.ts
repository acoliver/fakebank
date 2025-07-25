import type { Request, Response, NextFunction } from 'express';
import { CustomerService } from '@services/CustomerService';
import type { CreateCustomerRequest, UpdateCustomerRequest, CustomerSearchRequest, ApiResponse, CustomerResponse, PaginatedData } from '@shared/types';
import { ValidationError } from '@utils/errors';
import type { Customer } from '@models/Customer';

export class CustomerController {
  private customerService: CustomerService;

  constructor(customerService: CustomerService) {
    this.customerService = customerService;
  }

  public async create(req: Request<{}, {}, CreateCustomerRequest>, res: Response<ApiResponse<CustomerResponse>>, next: NextFunction): Promise<void> {
    try {
      // Validate required fields
      const requiredFields = ['firstName', 'lastName', 'email', 'phone', 'address', 'city', 'state', 'zip', 'ssn'];
      const missingFields = requiredFields.filter(field => !req.body[field as keyof CreateCustomerRequest]);
      
      if (missingFields.length > 0) {
        throw new ValidationError(`Missing required fields: ${missingFields.join(', ')}`);
      }
      
      const customer = await this.customerService.create(req.body);
      const response: ApiResponse<CustomerResponse> = {
        success: true,
        data: this.mapCustomerToResponse(customer)
      };
      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }

  public async findById(req: Request<{ id: string }>, res: Response<ApiResponse<CustomerResponse>>, next: NextFunction): Promise<void> {
    try {
      // Validate ID format
      if (!this.isValidCustomerId(req.params.id)) {
        res.status(400).json({
          success: false,
          error: { message: 'Invalid customer ID format' }
        });
        return;
      }
      
      const customer = await this.customerService.findById(req.params.id);
      
      if (!customer) {
        res.status(404).json({
          success: false,
          error: { message: `Customer with id ${req.params.id} not found` }
        });
        return;
      }
      
      const response: ApiResponse<CustomerResponse> = {
        success: true,
        data: this.mapCustomerToResponse(customer)
      };
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  public async findAll(req: Request<{}, {}, {}, { limit?: string; offset?: string; ssn?: string }>, res: Response<ApiResponse<PaginatedData<CustomerResponse>>>, next: NextFunction): Promise<void> {
    try {
      // Validate SSN not in query params
      if (req.query.ssn) {
        throw new ValidationError('SSN cannot be passed in query parameters');
      }
      
      const { limit, offset } = this.validatePaginationParams(req.query.limit, req.query.offset);
      const result = await this.customerService.findAll(limit, offset);
      
      const response: ApiResponse<PaginatedData<CustomerResponse>> = {
        success: true,
        data: {
          items: result.data.map(c => this.mapCustomerToResponse(c)),
          total: result.total,
          limit: result.limit,
          offset: result.offset
        }
      };
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  public async update(req: Request<{ id: string }, {}, UpdateCustomerRequest>, res: Response<ApiResponse<CustomerResponse>>, next: NextFunction): Promise<void> {
    try {
      // Validate ID format
      if (!this.isValidCustomerId(req.params.id)) {
        res.status(400).json({
          success: false,
          error: { message: 'Invalid customer ID format' }
        });
        return;
      }
      
      const customer = await this.customerService.update(req.params.id, req.body, req.user?.role);
      const response: ApiResponse<CustomerResponse> = {
        success: true,
        data: this.mapCustomerToResponse(customer)
      };
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  public async delete(req: Request<{ id: string }>, res: Response<ApiResponse<void>>, next: NextFunction): Promise<void> {
    try {
      // Validate ID format
      if (!this.isValidCustomerId(req.params.id)) {
        res.status(400).json({
          success: false,
          error: { message: 'Invalid customer ID format' }
        });
        return;
      }
      
      await this.customerService.softDelete(req.params.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }

  public async purge(req: Request<{ id: string }>, res: Response<ApiResponse<void>>, next: NextFunction): Promise<void> {
    try {
      // Validate ID format
      if (!this.isValidCustomerId(req.params.id)) {
        res.status(400).json({
          success: false,
          error: { message: 'Invalid customer ID format' }
        });
        return;
      }
      
      await this.customerService.purge(req.params.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }

  public async search(req: Request<{}, {}, CustomerSearchRequest>, res: Response<ApiResponse<PaginatedData<CustomerResponse>>>, next: NextFunction): Promise<void> {
    try {
      // Validate SSN not in query params
      if (req.query['ssn']) {
        throw new ValidationError('SSN cannot be passed in query parameters');
      }
      
      const result = await this.customerService.search(req.body);
      
      const response: ApiResponse<PaginatedData<CustomerResponse>> = {
        success: true,
        data: {
          items: result.data.map(c => this.mapCustomerToResponse(c)),
          total: result.total,
          limit: result.limit,
          offset: result.offset
        }
      };
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  private mapCustomerToResponse(customer: Customer): CustomerResponse {
    return {
      id: customer.id,
      firstName: customer.firstName,
      lastName: customer.lastName,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      city: customer.city,
      state: customer.state,
      zip: customer.zip,
      ssn: customer.ssn,
      createdAt: customer.createdAt.toISOString(),
      updatedAt: customer.updatedAt.toISOString()
    };
  }

  private validatePaginationParams(limit?: string, offset?: string): { limit: number; offset: number } {
    const parsedLimit = limit ? parseInt(limit, 10) : 10;
    const parsedOffset = offset ? parseInt(offset, 10) : 0;
    
    if (isNaN(parsedLimit) || parsedLimit < 1) {
      throw new ValidationError('Invalid limit parameter');
    }
    
    if (isNaN(parsedOffset) || parsedOffset < 0) {
      throw new ValidationError('Invalid offset parameter');
    }
    
    return {
      limit: parsedLimit,
      offset: parsedOffset
    };
  }
  
  private isValidCustomerId(id: string): boolean {
    // Customer ID format: A-999-999-999
    const idPattern = /^[A-Z]-\d{3}-\d{3}-\d{3}$/;
    return idPattern.test(id);
  }
}