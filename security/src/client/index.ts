export { SecurityClient } from './SecurityClient.js';
export type { SecurityClientConfig } from './SecurityClient.js';
export type { 
  UserRole,
  UserInfo,
  LoginResponse,
  TokenVerificationResponse,
  CreateUserRequest,
  UpdateUserRequest
} from './types.js';

export const ROLES = {
  CUSTOMER_SERVICE: 'CUSTOMER_SERVICE',
  BRANCH_MANAGER: 'BRANCH_MANAGER',
  SUPERVISOR: 'SUPERVISOR',
  INFORMATION: 'INFORMATION'
} as const;