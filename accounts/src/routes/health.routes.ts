import { Router } from 'express';
import { HealthController } from '@controllers/HealthController';
import { authenticate } from '@middleware/auth';

const router = Router();
const healthController = new HealthController();

router.get('/health', healthController.health.bind(healthController));
router.get('/health/detailed', authenticate, healthController.detailedHealth.bind(healthController));

export default router;