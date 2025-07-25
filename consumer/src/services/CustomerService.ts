import { Repository } from 'typeorm';
import { Customer } from '@models/Customer';
import type { CreateCustomerDto, UpdateCustomerDto, CustomerSearchDto, PaginatedResponse } from '../types';
import { ValidationError, NotFoundError, ConflictError } from '@utils/errors';
import { CustomerIdGenerator } from '@utils/idGenerator';
import { Config } from '@config/index';
import { logger } from '@utils/logger';
import crypto from 'crypto';

export class CustomerService {
  private customerRepository: Repository<Customer>;

  constructor(customerRepository: Repository<Customer>) {
    this.customerRepository = customerRepository;
  }

  public async create(dto: CreateCustomerDto): Promise<Customer> {
    this.validateCustomerData(dto);
    
    const customer = new Customer();
    customer.id = CustomerIdGenerator.generate();
    customer.firstName = dto.firstName;
    customer.lastName = dto.lastName;
    customer.email = dto.email;
    customer.phone = dto.phone;
    customer.address = dto.address;
    customer.city = dto.city;
    customer.state = dto.state;
    customer.zip = dto.zip;
    customer.ssn = this.encryptSsn(dto.ssn);
    customer.ssnHash = this.hashSsnForSearch(dto.ssn);
    
    try {
      const saved = await this.customerRepository.save(customer);
      saved.ssn = this.maskSsn(dto.ssn);
      
      logger.info('Customer created', { customerId: saved.id });
      return saved;
    } catch (error: any) {
      if (error.message?.includes('UNIQUE constraint failed')) {
        if (error.message.includes('customers.email')) {
          throw new ConflictError('Customer with this email already exists');
        }
      }
      throw error;
    }
  }

  public async findById(id: string): Promise<Customer | null> {
    const customer = await this.customerRepository.findOne({
      where: { id }
    });
    
    if (customer) {
      const decrypted = this.decryptSsn(customer.ssn);
      customer.ssn = this.maskSsn(decrypted);
    }
    
    return customer;
  }

  public async findAll(limit: number, offset: number): Promise<PaginatedResponse<Customer>> {
    const config = Config.get();
    const effectiveLimit = Math.min(limit, config.maxRecordsPerQuery);
    
    const [customers, total] = await this.customerRepository.findAndCount({
      skip: offset,
      take: effectiveLimit
    });
    
    // Mask SSNs
    customers.forEach(customer => {
      const decrypted = this.decryptSsn(customer.ssn);
      customer.ssn = this.maskSsn(decrypted);
    });
    
    return {
      data: customers,
      total,
      limit: effectiveLimit,
      offset
    };
  }

  public async update(id: string, dto: UpdateCustomerDto, userRole?: string): Promise<Customer> {
    const customer = await this.customerRepository.findOne({ where: { id } });
    
    if (!customer) {
      throw new NotFoundError('Customer', id);
    }
    
    // Check if SSN update is allowed
    if (dto.ssn && userRole !== 'SUPERVISOR') {
      throw new ValidationError('Only SUPERVISOR role can update SSN');
    }
    
    this.validateCustomerData(dto);
    
    Object.assign(customer, dto);
    
    if (dto.ssn) {
      customer.ssn = this.encryptSsn(dto.ssn);
    }
    
    const updated = await this.customerRepository.save(customer);
    
    const decrypted = this.decryptSsn(updated.ssn);
    updated.ssn = this.maskSsn(decrypted);
    
    logger.info('Customer updated', { customerId: id });
    return updated;
  }

  public async softDelete(id: string): Promise<void> {
    const customer = await this.customerRepository.findOne({ where: { id } });
    
    if (!customer) {
      throw new NotFoundError('Customer', id);
    }
    
    await this.customerRepository.softDelete(id);
    logger.info('Customer soft deleted', { customerId: id });
  }

  public async purge(id: string): Promise<void> {
    const customer = await this.customerRepository.findOne({
      where: { id },
      withDeleted: true
    });
    
    if (!customer) {
      throw new NotFoundError('Customer', id);
    }
    
    if (!customer.deletedAt) {
      throw new ValidationError('Cannot purge active customer');
    }
    
    await this.customerRepository.delete(id);
    logger.info('Customer permanently deleted', { customerId: id });
  }

  public async search(criteria: CustomerSearchDto): Promise<PaginatedResponse<Customer>> {
    if (!criteria.ssn && !criteria.email && !criteria.lastName) {
      throw new ValidationError('Search criteria required');
    }
    
    const config = Config.get();
    const limit = Math.min(criteria.limit || config.maxRecordsPerQuery, config.maxRecordsPerQuery);
    const offset = criteria.offset || 0;
    
    const queryBuilder = this.customerRepository.createQueryBuilder('customer');
    queryBuilder.where('customer.deletedAt IS NULL');
    
    if (criteria.ssn) {
      // Search by SSN hash
      const ssnHash = this.hashSsnForSearch(criteria.ssn);
      logger.debug('Searching for SSN', { 
        original: criteria.ssn, 
        hash: ssnHash.substring(0, 10) + '...' 
      });
      queryBuilder.andWhere('customer.ssnHash = :ssnHash', { ssnHash });
    }
    
    if (criteria.email) {
      queryBuilder.andWhere('customer.email = :email', { email: criteria.email });
    }
    
    if (criteria.lastName) {
      queryBuilder.andWhere('customer.lastName = :lastName', { lastName: criteria.lastName });
    }
    
    if (criteria.state) {
      queryBuilder.andWhere('customer.state = :state', { state: criteria.state });
    }
    
    queryBuilder.skip(offset).take(limit);
    
    const [customers, total] = await queryBuilder.getManyAndCount();
    
    // Mask SSNs
    customers.forEach(customer => {
      const decrypted = this.decryptSsn(customer.ssn);
      customer.ssn = this.maskSsn(decrypted);
    });
    
    return {
      data: customers,
      total,
      limit,
      offset
    };
  }

  public async generateSeedData(count: number): Promise<void> {
    const firstNames = ['John', 'Jane', 'Michael', 'Sarah', 'David', 'Emily', 'Robert', 'Lisa', 'James', 'Mary'];
    const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez'];
    const cities = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'San Jose'];
    const states = ['NY', 'CA', 'IL', 'TX', 'AZ', 'PA', 'TX', 'CA', 'TX', 'CA'];
    
    for (let i = 0; i < count; i++) {
      const firstName = firstNames[Math.floor(Math.random() * firstNames.length)] || 'John';
      const lastName = lastNames[Math.floor(Math.random() * lastNames.length)] || 'Doe';
      const cityIndex = Math.floor(Math.random() * cities.length);
      
      const customer = new Customer();
      customer.id = CustomerIdGenerator.generate();
      customer.firstName = firstName;
      customer.lastName = lastName;
      customer.email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@example.com`;
      customer.phone = `555-${String(Math.floor(Math.random() * 900) + 100)}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
      customer.address = `${Math.floor(Math.random() * 9999) + 1} ${['Main', 'Oak', 'Elm', 'Maple', 'Cedar'][Math.floor(Math.random() * 5)]} St`;
      customer.city = cities[cityIndex] || 'New York';
      customer.state = states[cityIndex] || 'NY';
      customer.zip = String(10000 + Math.floor(Math.random() * 90000));
      const ssn = `${String(Math.floor(Math.random() * 900) + 100)}-${String(Math.floor(Math.random() * 90) + 10)}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
      customer.ssn = this.encryptSsn(ssn);
      customer.ssnHash = this.hashSsnForSearch(ssn);
      
      await this.customerRepository.save(customer);
    }
    
    logger.info('Seed data generated', { count });
  }

  private encryptSsn(ssn: string): string {
    const algorithm = 'aes-256-cbc';
    const key = crypto.scryptSync(Config.get().encryption.ssnEncryptionKey, 'salt', 32);
    const iv = crypto.randomBytes(16);
    
    const cipher = crypto.createCipheriv(algorithm, key, iv);
    let encrypted = cipher.update(ssn, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    return `encrypted:${iv.toString('hex')}:${encrypted}`;
  }
  
  private hashSsnForSearch(ssn: string): string {
    // Create a deterministic hash for SSN search
    const key = Config.get().encryption.ssnEncryptionKey;
    return crypto.createHmac('sha256', key).update(ssn).digest('hex');
  }

  private decryptSsn(encryptedSsn: string): string {
    if (!encryptedSsn.startsWith('encrypted:')) {
      return encryptedSsn; // Not encrypted
    }
    
    const parts = encryptedSsn.split(':');
    if (parts.length !== 3) {
      throw new Error('Invalid encrypted SSN format');
    }
    
    const algorithm = 'aes-256-cbc';
    const key = crypto.scryptSync(Config.get().encryption.ssnEncryptionKey, 'salt', 32);
    const ivHex = parts[1];
    const encrypted = parts[2];
    
    if (!ivHex || !encrypted) {
      throw new Error('Invalid encrypted SSN format');
    }
    
    const iv = Buffer.from(ivHex, 'hex');
    
    const decipher = crypto.createDecipheriv(algorithm, key, iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }

  private maskSsn(ssn: string): string {
    if (!ssn || ssn.length < 4) {
      return 'XXX-XX-XXXX';
    }
    
    // Show only last 4 digits
    const last4 = ssn.slice(-4);
    return `XXX-XX-${last4}`;
  }

  private validateCustomerData(dto: CreateCustomerDto | UpdateCustomerDto): void {
    // Validate field lengths
    if ('firstName' in dto && dto.firstName !== undefined && dto.firstName.length > 100) {
      throw new ValidationError('First name must be 100 characters or less', 'firstName');
    }
    
    if ('lastName' in dto && dto.lastName !== undefined && dto.lastName.length > 100) {
      throw new ValidationError('Last name must be 100 characters or less', 'lastName');
    }
    
    if ('email' in dto && dto.email !== undefined && dto.email.length > 255) {
      throw new ValidationError('Email must be 255 characters or less', 'email');
    }
    
    if ('address' in dto && dto.address !== undefined && dto.address.length > 255) {
      throw new ValidationError('Address must be 255 characters or less', 'address');
    }
    
    if ('city' in dto && dto.city !== undefined && dto.city.length > 100) {
      throw new ValidationError('City must be 100 characters or less', 'city');
    }
    
    // Validate email if provided
    if ('email' in dto && dto.email !== undefined) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(dto.email)) {
        throw new ValidationError('Invalid email format', 'email');
      }
    }
    
    // Validate SSN if provided
    if ('ssn' in dto && dto.ssn !== undefined) {
      const ssnRegex = /^\d{3}-\d{2}-\d{4}$/;
      if (!ssnRegex.test(dto.ssn)) {
        throw new ValidationError('Invalid SSN format (XXX-XX-XXXX)', 'ssn');
      }
    }
    
    // Validate state if provided
    if ('state' in dto && dto.state !== undefined) {
      if (dto.state.length !== 2) {
        throw new ValidationError('State must be 2 characters', 'state');
      }
    }
    
    // Validate required fields for create
    if ('firstName' in dto && 'lastName' in dto) {
      const requiredFields = ['firstName', 'lastName', 'email', 'phone', 'address', 'city', 'state', 'zip', 'ssn'];
      for (const field of requiredFields) {
        if (!(field in dto) || !(dto as any)[field]) {
          throw new ValidationError(`${field} is required`, field);
        }
      }
    }
  }
}