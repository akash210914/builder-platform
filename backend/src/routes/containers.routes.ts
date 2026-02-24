import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { containerService } from '../services/containers/ContainerService';

const router = Router();

// GET /api/containers/:serverId
router.get(
  '/:serverId',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const containers = await containerService.getContainers(req.params.serverId);
    res.json(containers);
  })
);

export default router;
