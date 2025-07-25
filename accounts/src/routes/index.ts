import { Router } from 'express';
import accountRoutes from './account.routes';
import healthRoutes from './health.routes';

const router = Router();

router.use('/api/v1', healthRoutes);
router.use('/api/v1/accounts', accountRoutes);

export default router;