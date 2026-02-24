import { Router } from 'express';
import authRoutes from './auth.routes';
import serversRoutes from './servers.routes';
import metricsRoutes from './metrics.routes';
import containersRoutes from './containers.routes';
import logsRoutes from './logs.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/servers', serversRoutes);
router.use('/metrics', metricsRoutes);
router.use('/containers', containersRoutes);
router.use('/logs', logsRoutes);

export default router;
