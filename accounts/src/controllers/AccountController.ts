import { Request, Response, NextFunction } from 'express';
import { AccountService } from '@services/AccountService';
import { ConsumerService } from '@services/ConsumerService';
import { NotFoundError, ValidationError } from '@utils/errors';
import { logger } from '@utils/logger';
import { maskAccountNumber } from '@utils/accountNumberGenerator';
import { CreateAccountDto, UpdateAccountDto, AccountSearchParams, AccountHistoryParams } from '@app-types/account.types';
import { PaginationParams } from '@app-types/index';
import { AuthenticatedRequest } from '@middleware/auth';

export class AccountController {
  private accountService: AccountService;
  private consumerService: ConsumerService;

  constructor() {
    this.accountService = new AccountService();
    this.consumerService = new ConsumerService();
  }

  public async createAccount(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const createAccountDto: CreateAccountDto = req.body;
      logger.info('Creating account', { consumerId: createAccountDto.consumerId, accountType: createAccountDto.accountType });
      
      // Verify consumer exists
      const consumerExists = await this.consumerService.verifyConsumerExists(createAccountDto.consumerId);
      if (!consumerExists) {
        throw new ValidationError('Consumer not found');
      }
      
      // Create the account
      const account = await this.accountService.createAccount(createAccountDto);
      
      logger.info('Account created successfully', { 
        accountId: account.id,
        accountNumber: maskAccountNumber(account.accountNumber, account.accountType),
        consumerId: account.consumerId 
      });
      
      res.status(201).json(account);
    } catch (error) {
      next(error);
    }
  }

  public async getAccountById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      logger.info('Getting account by id', { id });
      
      const account = await this.accountService.getAccountById(id);
      
      if (!account) {
        throw new NotFoundError('Account', id);
      }
      
      logger.info('Account retrieved successfully', { 
        accountId: account.id,
        accountNumber: maskAccountNumber(account.accountNumber, account.accountType)
      });
      
      res.json(account);
    } catch (error) {
      next(error);
    }
  }

  public async getAccountByNumber(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { number } = req.params;
      logger.info('Getting account by number', { number: number ? '****' + number.slice(-4) : 'undefined' });
      
      const account = await this.accountService.getAccountByNumber(number);
      
      if (!account) {
        throw new NotFoundError('Account', number);
      }
      
      // Fetch consumer information
      let consumer = null;
      try {
        consumer = await this.consumerService.getConsumerById(account.consumerId);
      } catch (error) {
        logger.warn('Failed to fetch consumer info', { consumerId: account.consumerId, error });
      }
      
      const response = {
        ...account,
        consumer: consumer || undefined
      };
      
      logger.info('Account with consumer info retrieved successfully', { 
        accountId: account.id,
        accountNumber: maskAccountNumber(account.accountNumber, account.accountType),
        hasConsumerInfo: !!consumer
      });
      
      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  public async getAccountsByConsumer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { consumerId } = req.params;
      logger.info('Getting accounts by consumer', { consumerId });
      
      const accounts = await this.accountService.getAccountsByConsumer(consumerId);
      
      logger.info('Consumer accounts retrieved successfully', { 
        consumerId,
        accountCount: accounts.length 
      });
      
      res.json(accounts);
    } catch (error) {
      next(error);
    }
  }

  public async updateAccount(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const updateAccountDto: UpdateAccountDto = req.body;
      logger.info('Updating account', { id, updates: updateAccountDto });
      
      const updatedAccount = await this.accountService.updateAccount(id, updateAccountDto);
      
      logger.info('Account updated successfully', { 
        accountId: updatedAccount.id,
        accountNumber: maskAccountNumber(updatedAccount.accountNumber, updatedAccount.accountType),
        status: updatedAccount.status
      });
      
      res.json(updatedAccount);
    } catch (error) {
      next(error);
    }
  }

  public async deleteAccount(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      logger.info('Deleting account (soft delete)', { id });
      
      // Soft delete by setting status to closed
      await this.accountService.deleteAccount(id);
      
      logger.info('Account soft deleted successfully', { accountId: id });
      
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }

  public async searchAccounts(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const searchParams: AccountSearchParams = req.query as any;
      const paginationParams: PaginationParams = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20,
        sortBy: req.query.sortBy as string || 'createdAt',
        sortOrder: (req.query.sortOrder as string || 'desc') as 'asc' | 'desc'
      };
      
      logger.info('Searching accounts', { searchParams, paginationParams });
      
      // If consumerName is provided, first search consumers by name
      if (searchParams.consumerName) {
        try {
          const consumers = await this.consumerService.searchConsumersByName(searchParams.consumerName);
          
          if (consumers.length === 0) {
            // No consumers found, return empty result
            res.json({
              data: [],
              meta: {
                total: 0,
                page: paginationParams.page,
                limit: paginationParams.limit,
                totalPages: 0
              }
            });
            return;
          }
          
          // Get unique consumer IDs
          const consumerIds = [...new Set(consumers.map(c => c.id))];
          
          // Search accounts for all matching consumer IDs
          const allAccountsPromises = consumerIds.map(consumerId => 
            this.accountService.searchAccounts({ ...searchParams, consumerId }, paginationParams)
          );
          
          const allAccountsResults = await Promise.all(allAccountsPromises);
          
          // Combine results
          const allAccounts = allAccountsResults.flatMap(result => result.data);
          const totalAccounts = allAccountsResults.reduce((sum, result) => sum + result.meta.total, 0);
          
          // Apply pagination to combined results
          const page = paginationParams.page || 1;
          const limit = paginationParams.limit || 20;
          const start = (page - 1) * limit;
          const paginatedAccounts = allAccounts.slice(start, start + limit);
          
          res.json({
            data: paginatedAccounts,
            meta: {
              total: totalAccounts,
              page: page,
              limit: limit,
              totalPages: Math.ceil(totalAccounts / limit)
            }
          });
        } catch (error) {
          logger.error('Error searching consumers by name', { consumerName: searchParams.consumerName, error });
          // Continue with regular search without consumer name filter
          delete searchParams.consumerName;
        }
      } else {
        // Regular search without consumer name
        const result = await this.accountService.searchAccounts(searchParams, paginationParams);
        
        logger.info('Account search completed', { 
          total: result.meta.total,
          returned: result.data.length 
        });
        
        res.json(result);
      }
    } catch (error) {
      next(error);
    }
  }

  public async getAccountHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const historyParams: AccountHistoryParams = {
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string,
        limit: req.query.limit ? parseInt(req.query.limit as string) : undefined
      };
      
      logger.info('Getting account history', { accountId: id, params: historyParams });
      
      // Validate date formats if provided
      if (historyParams.startDate && isNaN(Date.parse(historyParams.startDate))) {
        throw new ValidationError('Invalid startDate format');
      }
      
      if (historyParams.endDate && isNaN(Date.parse(historyParams.endDate))) {
        throw new ValidationError('Invalid endDate format');
      }
      
      // Apply role-based restrictions
      const authReq = req as AuthenticatedRequest;
      if (authReq.user && authReq.user.roles.includes('CUSTOMER_SERVICE')) {
        // CUSTOMER_SERVICE can only see 3 months of history
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
        
        if (!historyParams.startDate || new Date(historyParams.startDate) < threeMonthsAgo) {
          historyParams.startDate = threeMonthsAgo.toISOString();
        }
        
        logger.info('Applied CUSTOMER_SERVICE history restriction', { 
          accountId: id, 
          restrictedStartDate: historyParams.startDate 
        });
      }
      
      const history = await this.accountService.getAccountHistory(id, historyParams);
      
      logger.info('Account history retrieved successfully', { 
        accountId: id,
        snapshotCount: history.length
      });
      
      res.json(history);
    } catch (error) {
      next(error);
    }
  }
}