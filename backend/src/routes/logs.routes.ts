import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import { validateQuery } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { SSHConnectionPool } from '../services/ssh/SSHConnectionPool';
import { SSHCommandRunner } from '../services/ssh/SSHCommandRunner';
import { parseLine } from '../services/logs/LogParser';

const router = Router();

const logsQuerySchema = z.object({
  tail: z.string().default('100').transform(Number),
  level: z.enum(['INFO', 'WARN', 'ERROR', 'DEBUG', 'UNKNOWN']).optional(),
});

// GET /api/logs/:serverId/:containerId
router.get(
  '/:serverId/:containerId',
  requireAuth,
  validateQuery(logsQuerySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { serverId, containerId } = req.params;
    const { tail, level } = req.query as { tail: number; level?: string };

    const pool = SSHConnectionPool.getInstance();
    const client = await pool.getConnection(serverId);

    const output = await SSHCommandRunner.exec(
      client,
      `docker logs --tail ${tail} --timestamps ${containerId} 2>&1`,
      30000
    );

    const lines = output
      .split('\n')
      .filter(l => l.trim())
      .map(l => parseLine(l, containerId, serverId, containerId));

    const filtered = level ? lines.filter(l => l.level === level) : lines;

    res.json(filtered);
  })
);

export default router;
