import { Router } from 'express';
import { AccountController } from '@controllers/AccountController';
import { authenticate, authorize } from '@middleware/auth';
import { validateRequest } from '@middleware/validation';
import {
  createAccountSchema,
  updateAccountSchema,
  searchAccountSchema,
  accountHistorySchema,
} from '@utils/validation';

const router = Router();
const accountController = new AccountController();

// All routes require authentication
router.use(authenticate);

// Create account - requires BRANCH_MANAGER or SUPERVISOR role
router.post(
  '/',
  authorize('BRANCH_MANAGER', 'SUPERVISOR'),
  validateRequest(createAccountSchema),
  accountController.createAccount.bind(accountController)
);

// Get all accounts with pagination
router.get('/', accountController.searchAccounts.bind(accountController));

// Search accounts
router.post(
  '/search',
  validateRequest(searchAccountSchema),
  accountController.searchAccounts.bind(accountController)
);

// Get account by number - specific route before parameterized routes
router.get('/by-number/:number', accountController.getAccountByNumber.bind(accountController));

// Get accounts by consumer - specific route before parameterized routes
router.get('/consumer/:consumerId', accountController.getAccountsByConsumer.bind(accountController));

// Get account by ID
router.get('/:id', accountController.getAccountById.bind(accountController));

// Update account - requires BRANCH_MANAGER or SUPERVISOR role
router.put(
  '/:id',
  authorize('BRANCH_MANAGER', 'SUPERVISOR'),
  validateRequest(updateAccountSchema),
  accountController.updateAccount.bind(accountController)
);

// Delete account - requires SUPERVISOR role only
router.delete(
  '/:id',
  authorize('SUPERVISOR'),
  accountController.deleteAccount.bind(accountController)
);

// Get account history
router.get(
  '/:id/history',
  validateRequest(accountHistorySchema, 'query'),
  accountController.getAccountHistory.bind(accountController)
);

export default router;