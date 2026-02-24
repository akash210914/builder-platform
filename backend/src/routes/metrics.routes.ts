import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import { validateQuery } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { metricsCollector } from '../services/metrics/MetricsCollector';
import { getDb } from '../db';
import { SSHConnectionPool } from '../services/ssh/SSHConnectionPool';
import { decrypt } from '../utils/crypto';
import { ServerRecord, SSHCredentialRecord } from '../types/server.types';

const router = Router({ mergeParams: true });

const historyQuerySchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  resolution: z.enum(['1m', '5m', '15m']).default('1m'),
});

// GET /api/metrics/:serverId/latest
router.get(
  '/:serverId/latest',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const { serverId } = req.params;
    const db = getDb();

    // Ensure SSH connection is primed
    const server = db.prepare('SELECT * FROM servers WHERE id = ?').get(serverId) as ServerRecord | undefined;
    if (!server) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Server not found' } });
      return;
    }

    const creds = db.prepare('SELECT * FROM ssh_credentials WHERE server_id = ?').get(serverId) as SSHCredentialRecord | undefined;
    if (!creds) {
      res.status(400).json({ error: { code: 'NO_CREDENTIALS', message: 'No SSH credentials' } });
      return;
    }

    const pool = SSHConnectionPool.getInstance();
    await pool.getConnection(serverId, {
      host: server.host,
      port: server.port,
      username: creds.username,
      privateKey: creds.private_key_enc ? decrypt(creds.private_key_enc) : undefined,
      password: creds.password_enc ? decrypt(creds.password_enc) : undefined,
      passphrase: creds.passphrase_enc ? decrypt(creds.passphrase_enc) : undefined,
    });

    const snapshot = await metricsCollector.collectAll(serverId);
    res.json(snapshot);
  })
);

// GET /api/metrics/:serverId/history
router.get(
  '/:serverId/history',
  requireAuth,
  validateQuery(historyQuerySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { serverId } = req.params;
    const { from, to, resolution } = req.query as { from?: string; to?: string; resolution: string };
    const db = getDb();

    const resolutionMinutes = resolution === '15m' ? 15 : resolution === '5m' ? 5 : 1;

    let query = `SELECT * FROM metric_snapshots WHERE server_id = ?`;
    const params: unknown[] = [serverId];

    if (from) { query += ` AND collected_at >= ?`; params.push(from); }
    if (to) { query += ` AND collected_at <= ?`; params.push(to); }
    query += ` ORDER BY collected_at DESC LIMIT ${resolutionMinutes === 1 ? 60 : resolutionMinutes === 5 ? 288 : 96}`;

    const rows = db.prepare(query).all(...params) as Array<{
      collected_at: string;
      cpu_json: string;
      memory_json: string;
      disk_json: string;
      network_json: string;
    }>;

    const result = rows.map(r => ({
      collected_at: r.collected_at,
      cpu: JSON.parse(r.cpu_json),
      memory: JSON.parse(r.memory_json),
      disk: JSON.parse(r.disk_json),
      network: JSON.parse(r.network_json),
    }));

    res.json(result);
  })
);

export default router;
