import { Repository, Between, Like, In } from 'typeorm';
import { Account } from '@models/Account';
import { AccountSnapshot } from '@models/AccountSnapshot';
import { AppDataSource } from '@config/database';
import {
  CreateAccountDto,
  UpdateAccountDto,
  AccountSearchParams,
  AccountHistoryParams,
  AccountStatus,
} from '@app-types/account.types';
import { PaginationParams, PaginatedResponse } from '@app-types/index';
import { NotFoundError, ValidationError, ConflictError } from '@utils/errors';
import { logger } from '@utils/logger';
import { generateAccountNumber } from '@utils/accountNumberGenerator';
import { formatStatementDate, getStatementDate } from '@utils/dateUtils';

export class AccountService {
  private accountRepository: Repository<Account>;
  private snapshotRepository: Repository<AccountSnapshot>;

  constructor() {
    this.accountRepository = AppDataSource.getRepository(Account);
    this.snapshotRepository = AppDataSource.getRepository(AccountSnapshot);
  }

  public async createAccount(dto: CreateAccountDto): Promise<Account> {
    logger.info('Creating new account', { consumerId: dto.consumerId, accountType: dto.accountType });
    
    try {
      // Generate unique account number
      let accountNumber: string;
      let attempts = 0;
      const maxAttempts = 10;
      
      do {
        accountNumber = generateAccountNumber(dto.accountType);
        const existing = await this.accountRepository.findOne({ where: { accountNumber } });
        if (!existing) break;
        
        attempts++;
        if (attempts >= maxAttempts) {
          throw new ConflictError('Failed to generate unique account number after multiple attempts');
        }
      } while (true);
      
      // Create the account
      const account = this.accountRepository.create({
        consumerId: dto.consumerId,
        accountNumber,
        accountType: dto.accountType,
        status: 'active' as AccountStatus,
        openedDate: new Date(),
        metadata: dto.metadata,
      });
      
      const savedAccount = await this.accountRepository.save(account);
      
      logger.info('Account created successfully', { 
        accountId: savedAccount.id, 
        accountNumber: savedAccount.accountNumber,
        consumerId: savedAccount.consumerId,
        accountType: savedAccount.accountType
      });
      
      return savedAccount;
    } catch (error) {
      logger.error('Failed to create account', { error, dto });
      throw error;
    }
  }

  public async getAccountById(id: string): Promise<Account | null> {
    logger.info('Getting account by id', { id });
    
    try {
      const account = await this.accountRepository.findOne({ where: { id } });
      
      if (account) {
        logger.info('Account found', { accountId: id });
      } else {
        logger.warn('Account not found', { accountId: id });
      }
      
      return account;
    } catch (error) {
      logger.error('Failed to get account by id', { error, id });
      throw error;
    }
  }

  public async getAccountByNumber(accountNumber: string): Promise<Account | null> {
    logger.info('Getting account by number', { accountNumber });
    
    try {
      const account = await this.accountRepository.findOne({ where: { accountNumber } });
      
      if (account) {
        logger.info('Account found', { accountNumber });
      } else {
        logger.warn('Account not found', { accountNumber });
      }
      
      return account;
    } catch (error) {
      logger.error('Failed to get account by number', { error, accountNumber });
      throw error;
    }
  }

  public async getAccountsByConsumer(consumerId: string): Promise<Account[]> {
    logger.info('Getting accounts by consumer', { consumerId });
    
    try {
      const accounts = await this.accountRepository.find({
        where: { consumerId },
        order: { createdAt: 'DESC' },
      });
      
      logger.info('Found accounts for consumer', { consumerId, count: accounts.length });
      
      return accounts;
    } catch (error) {
      logger.error('Failed to get accounts by consumer', { error, consumerId });
      throw error;
    }
  }

  public async updateAccount(id: string, dto: UpdateAccountDto): Promise<Account> {
    logger.info('Updating account', { id, dto });
    
    try {
      const account = await this.accountRepository.findOne({ where: { id } });
      
      if (!account) {
        throw new NotFoundError('Account', id);
      }
      
      // Update fields
      if (dto.status !== undefined) {
        // If changing status to closed, set closedDate
        if (dto.status === 'closed' && account.status !== 'closed') {
          account.closedDate = new Date();
          logger.info('Account being closed', { accountId: id });
        }
        account.status = dto.status;
      }
      
      if (dto.metadata !== undefined) {
        account.metadata = { ...account.metadata, ...dto.metadata } as any;
      }
      
      const updatedAccount = await this.accountRepository.save(account);
      
      logger.info('Account updated successfully', { 
        accountId: id,
        status: updatedAccount.status,
        closedDate: updatedAccount.closedDate
      });
      
      return updatedAccount;
    } catch (error) {
      logger.error('Failed to update account', { error, id, dto });
      throw error;
    }
  }

  public async deleteAccount(id: string): Promise<void> {
    logger.info('Deleting account (soft delete)', { id });
    
    try {
      const account = await this.accountRepository.findOne({ where: { id } });
      
      if (!account) {
        throw new NotFoundError('Account', id);
      }
      
      // Soft delete - set status to closed
      account.status = 'closed' as AccountStatus;
      account.closedDate = new Date();
      
      await this.accountRepository.save(account);
      
      logger.info('Account soft deleted successfully', { accountId: id });
    } catch (error) {
      logger.error('Failed to delete account', { error, id });
      throw error;
    }
  }

  public async searchAccounts(
    params: AccountSearchParams,
    pagination: PaginationParams
  ): Promise<PaginatedResponse<Account>> {
    logger.info('Searching accounts', { params, pagination });
    
    try {
      const page = pagination.page || 1;
      const limit = pagination.limit || 20;
      const skip = (page - 1) * limit;
      const sortBy = pagination.sortBy || 'createdAt';
      const sortOrder = pagination.sortOrder || 'desc';
      
      // Build query
      const queryBuilder = this.accountRepository.createQueryBuilder('account');
      
      // Apply filters
      if (params.consumerId) {
        queryBuilder.andWhere('account.consumerId = :consumerId', { consumerId: params.consumerId });
      }
      
      if (params.accountNumber) {
        queryBuilder.andWhere('account.accountNumber = :accountNumber', { accountNumber: params.accountNumber });
      }
      
      if (params.accountType) {
        queryBuilder.andWhere('account.accountType = :accountType', { accountType: params.accountType });
      }
      
      if (params.status) {
        queryBuilder.andWhere('account.status = :status', { status: params.status });
      }
      
      // By default, include closed accounts unless explicitly excluded
      if (params.includeClosed === false) {
        queryBuilder.andWhere('account.status != :closedStatus', { closedStatus: 'closed' });
      }
      
      // Note: consumerName search would require joining with consumer service data
      // This would need to be implemented with an external API call
      if (params.consumerName) {
        logger.warn('Consumer name search not yet implemented - requires consumer service integration');
      }
      
      // Apply sorting
      queryBuilder.orderBy(`account.${sortBy}`, sortOrder.toUpperCase() as 'ASC' | 'DESC');
      
      // Get total count
      const total = await queryBuilder.getCount();
      
      // Apply pagination
      queryBuilder.skip(skip).take(limit);
      
      // Execute query
      const accounts = await queryBuilder.getMany();
      
      const totalPages = Math.ceil(total / limit);
      
      logger.info('Account search completed', { 
        params, 
        total, 
        page, 
        limit,
        returned: accounts.length,
        includeClosed: params.includeClosed 
      });
      
      return {
        data: accounts,
        meta: {
          total,
          page,
          limit,
          totalPages,
        },
      };
    } catch (error) {
      logger.error('Failed to search accounts', { error, params, pagination });
      throw error;
    }
  }

  public async getAccountHistory(
    accountId: string,
    params: AccountHistoryParams
  ): Promise<AccountSnapshot[]> {
    logger.info('Getting account history', { accountId, params });
    
    try {
      // Verify account exists
      const account = await this.accountRepository.findOne({ where: { id: accountId } });
      if (!account) {
        throw new NotFoundError('Account', accountId);
      }
      
      const queryBuilder = this.snapshotRepository.createQueryBuilder('snapshot');
      
      // Filter by accountId
      queryBuilder.where('snapshot.accountId = :accountId', { accountId });
      
      // Apply date range filters
      if (params.startDate) {
        const startDate = new Date(params.startDate);
        queryBuilder.andWhere('snapshot.statementDate >= :startDate', { startDate });
      }
      
      if (params.endDate) {
        const endDate = new Date(params.endDate);
        queryBuilder.andWhere('snapshot.statementDate <= :endDate', { endDate });
      }
      
      // Apply limit
      if (params.limit && params.limit > 0) {
        queryBuilder.limit(params.limit);
      }
      
      // Order by statement date descending
      queryBuilder.orderBy('snapshot.statementDate', 'DESC');
      
      const snapshots = await queryBuilder.getMany();
      
      logger.info('Account history retrieved', { 
        accountId, 
        params,
        snapshotsCount: snapshots.length 
      });
      
      return snapshots;
    } catch (error) {
      logger.error('Failed to get account history', { error, accountId, params });
      throw error;
    }
  }

  public async createSnapshot(accountId: string, snapshot: Partial<AccountSnapshot>): Promise<AccountSnapshot> {
    logger.info('Creating account snapshot', { accountId, snapshot });
    
    try {
      // Verify account exists
      const account = await this.accountRepository.findOne({ where: { id: accountId } });
      if (!account) {
        throw new NotFoundError('Account', accountId);
      }
      
      // Validate required fields
      if (!snapshot.statementDate) {
        throw new ValidationError('Statement date is required');
      }
      
      if (snapshot.statementBalance === undefined || snapshot.statementBalance === null) {
        throw new ValidationError('Statement balance is required');
      }
      
      // Ensure statement date is a valid date
      const statementDate = new Date(snapshot.statementDate);
      if (isNaN(statementDate.getTime())) {
        throw new ValidationError('Invalid statement date');
      }
      
      // Adjust statement date to next business day if needed
      const adjustedDate = getStatementDate(statementDate);
      
      // Check for duplicate snapshot on the same statement date
      const existingSnapshot = await this.snapshotRepository.findOne({
        where: {
          accountId,
          statementDate: adjustedDate,
        },
      });
      
      if (existingSnapshot) {
        throw new ConflictError(`Snapshot already exists for account ${accountId} on ${formatStatementDate(adjustedDate)}`);
      }
      
      // Create the snapshot
      const newSnapshot = this.snapshotRepository.create({
        accountId,
        statementDate: adjustedDate,
        statementBalance: snapshot.statementBalance,
        paymentAmount: snapshot.paymentAmount,
        interestCharged: snapshot.interestCharged,
        feesCharged: snapshot.feesCharged,
        accountStatus: snapshot.accountStatus || account.status,
      });
      
      const savedSnapshot = await this.snapshotRepository.save(newSnapshot);
      
      logger.info('Account snapshot created successfully', {
        accountId,
        snapshotId: savedSnapshot.id,
        statementDate: formatStatementDate(savedSnapshot.statementDate),
        statementBalance: savedSnapshot.statementBalance,
      });
      
      return savedSnapshot;
    } catch (error) {
      logger.error('Failed to create account snapshot', { error, accountId, snapshot });
      throw error;
    }
  }

  public async generateAccountNumber(accountType: string): Promise<string> {
    logger.info('Generating account number', { accountType });
    
    try {
      // This method is now primarily for external use or testing
      // The createAccount method has its own logic for ensuring uniqueness
      const accountNumber = generateAccountNumber(accountType as any);
      
      logger.info('Account number generated', { accountType, accountNumber: accountNumber.slice(-4) });
      
      return accountNumber;
    } catch (error) {
      logger.error('Failed to generate account number', { error, accountType });
      throw error;
    }
  }
}