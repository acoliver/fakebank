import Joi from 'joi';
import { AccountType, AccountStatus } from '@app-types/account.types';

const accountTypes: AccountType[] = ['credit', 'checking', 'savings', 'ira', '401k', 'mortgage'];
const accountStatuses: AccountStatus[] = ['active', 'suspended', 'closed'];

export const createAccountSchema = Joi.object({
  consumerId: Joi.string().required().pattern(/^C-\d{3}-\d{3}-\d{3}$/),
  accountType: Joi.string().valid(...accountTypes).required(),
  metadata: Joi.object().required(),
});

export const updateAccountSchema = Joi.object({
  status: Joi.string().valid(...accountStatuses),
  metadata: Joi.object(),
}).min(1);

export const searchAccountSchema = Joi.object({
  consumerId: Joi.string().pattern(/^C-\d{3}-\d{3}-\d{3}$/),
  accountNumber: Joi.string(),
  accountType: Joi.string().valid(...accountTypes),
  status: Joi.string().valid(...accountStatuses),
  consumerName: Joi.string().min(2),
  includeClosed: Joi.boolean(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sortBy: Joi.string().valid('createdAt', 'accountNumber', 'accountType'),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
});

export const accountHistorySchema = Joi.object({
  startDate: Joi.date().iso(),
  endDate: Joi.date().iso(),
  limit: Joi.number().integer().min(1).max(100),
});

export const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sortBy: Joi.string(),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
});