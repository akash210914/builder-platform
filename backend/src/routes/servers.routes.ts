import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { getDb } from '../db';
import { encrypt, decrypt } from '../utils/crypto';
import { requireAuth, requireAdmin } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { SSHConnectionPool } from '../services/ssh/SSHConnectionPool';
import { ServerRecord, SSHCredentialRecord } from '../types/server.types';

const router = Router();

const createServerSchema = z.object({
  name: z.string().min(1).max(100),
  host: z.string().min(1),
  port: z.number().int().min(1).max(65535).default(22),
  environment: z.enum(['production', 'staging', 'dev']).default('production'),
  description: z.string().optional(),
  ssh: z.object({
    username: z.string().min(1),
    auth_type: z.enum(['key', 'password']),
    private_key: z.string().optional(),
    password: z.string().optional(),
    passphrase: z.string().optional(),
  }),
});

const updateServerSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  host: z.string().min(1).optional(),
  port: z.number().int().min(1).max(65535).optional(),
  environment: z.enum(['production', 'staging', 'dev']).optional(),
  description: z.string().optional(),
  is_active: z.boolean().optional(),
});

// GET /api/servers
router.get(
  '/',
  requireAuth,
  asyncHandler(async (_req: Request, res: Response) => {
    const db = getDb();
    const servers = db.prepare('SELECT id, name, host, port, environment, description, is_active, created_at, updated_at FROM servers').all();
    res.json(servers);
  })
);

// GET /api/servers/:id
router.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const db = getDb();
    const server = db
      .prepare('SELECT id, name, host, port, environment, description, is_active, created_at, updated_at FROM servers WHERE id = ?')
      .get(req.params.id) as ServerRecord | undefined;

    if (!server) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Server not found' } });
      return;
    }
    res.json(server);
  })
);

// POST /api/servers
router.post(
  '/',
  requireAdmin,
  validateBody(createServerSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const db = getDb();
    const { name, host, port, environment, description, ssh } = req.body;

    const result = db
      .prepare(
        'INSERT INTO servers (name, host, port, environment, description) VALUES (?, ?, ?, ?, ?)'
      )
      .run(name, host, port, environment, description ?? null);

    const serverId = result.lastInsertRowid;

    db.prepare(
      'INSERT INTO ssh_credentials (server_id, username, auth_type, private_key_enc, password_enc, passphrase_enc) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(
      serverId,
      ssh.username,
      ssh.auth_type,
      ssh.private_key ? encrypt(ssh.private_key) : null,
      ssh.password ? encrypt(ssh.password) : null,
      ssh.passphrase ? encrypt(ssh.passphrase) : null
    );

    const server = db
      .prepare('SELECT id, name, host, port, environment, description, is_active, created_at, updated_at FROM servers WHERE id = ?')
      .get(serverId);

    res.status(201).json(server);
  })
);

// PUT /api/servers/:id
router.put(
  '/:id',
  requireAdmin,
  validateBody(updateServerSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const db = getDb();
    const existing = db.prepare('SELECT id FROM servers WHERE id = ?').get(req.params.id);
    if (!existing) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Server not found' } });
      return;
    }

    const fields = req.body as Record<string, unknown>;
    const setClauses = Object.keys(fields)
      .filter(k => fields[k] !== undefined)
      .map(k => `${k} = ?`);
    const values = Object.keys(fields)
      .filter(k => fields[k] !== undefined)
      .map(k => (k === 'is_active' ? (fields[k] ? 1 : 0) : fields[k]));

    if (setClauses.length > 0) {
      db.prepare(
        `UPDATE servers SET ${setClauses.join(', ')}, updated_at = datetime('now') WHERE id = ?`
      ).run(...values, req.params.id);
    }

    const server = db
      .prepare('SELECT id, name, host, port, environment, description, is_active, created_at, updated_at FROM servers WHERE id = ?')
      .get(req.params.id);

    res.json(server);
  })
);

// DELETE /api/servers/:id
router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req: Request, res: Response) => {
    const db = getDb();
    const existing = db.prepare('SELECT id FROM servers WHERE id = ?').get(req.params.id);
    if (!existing) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Server not found' } });
      return;
    }

    // Disconnect SSH if connected
    SSHConnectionPool.getInstance().disconnect(req.params.id);

    db.prepare('DELETE FROM servers WHERE id = ?').run(req.params.id);
    res.json({ message: 'Server deleted' });
  })
);

// POST /api/servers/:id/test-connection
router.post(
  '/:id/test-connection',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const db = getDb();
    const server = db.prepare('SELECT * FROM servers WHERE id = ?').get(req.params.id) as ServerRecord | undefined;
    if (!server) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Server not found' } });
      return;
    }

    const creds = db
      .prepare('SELECT * FROM ssh_credentials WHERE server_id = ?')
      .get(req.params.id) as SSHCredentialRecord | undefined;

    if (!creds) {
      res.status(400).json({ error: { code: 'NO_CREDENTIALS', message: 'No SSH credentials found' } });
      return;
    }

    const start = Date.now();
    try {
      const pool = SSHConnectionPool.getInstance();
      const client = await pool.getConnection(req.params.id, {
        host: server.host,
        port: server.port,
        username: creds.username,
        privateKey: creds.private_key_enc ? decrypt(creds.private_key_enc) : undefined,
        password: creds.password_enc ? decrypt(creds.password_enc) : undefined,
        passphrase: creds.passphrase_enc ? decrypt(creds.passphrase_enc) : undefined,
      });

      const { SSHCommandRunner } = await import('../services/ssh/SSHCommandRunner');
      await SSHCommandRunner.exec(client, 'echo ok');

      res.json({ success: true, latency_ms: Date.now() - start });
    } catch (err) {
      res.json({
        success: false,
        latency_ms: Date.now() - start,
        error: (err as Error).message,
      });
    }
  })
);

export default router;
