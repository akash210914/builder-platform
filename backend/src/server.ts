import http from 'http';
import cron from 'node-cron';
import app from './app';
import { env } from './config/env';
import { initDatabase, closeDatabase, getDb } from './db';
import { initSockets } from './sockets';
import { authService } from './services/auth/AuthService';
import { SSHConnectionPool } from './services/ssh/SSHConnectionPool';
import { logger } from './utils/logger';

async function bootstrap(): Promise<void> {
  // Initialize database
  initDatabase();

  // Seed default admin user if no users exist
  if (authService.getUserCount() === 0) {
    await authService.createUser('admin', 'admin@builder.local', 'admin', 'admin');
    logger.warn('═══════════════════════════════════════════════════════════');
    logger.warn('  ⚠️  DEFAULT ADMIN USER CREATED: admin / admin           ');
    logger.warn('  ⚠️  CHANGE THIS PASSWORD IMMEDIATELY AFTER LOGIN!       ');
    logger.warn('═══════════════════════════════════════════════════════════');
  }

  // Create HTTP server
  const httpServer = http.createServer(app);

  // Attach socket.io
  initSockets(httpServer);

  // Scheduled cleanup: purge metric snapshots older than 24 hours
  cron.schedule('0 0 * * *', () => {
    try {
      const db = getDb();
      const result = db
        .prepare("DELETE FROM metric_snapshots WHERE collected_at < datetime('now', '-24 hours')")
        .run();
      logger.info({ deleted: result.changes }, 'Purged old metric snapshots');

      db.prepare("DELETE FROM container_snapshots WHERE collected_at < datetime('now', '-24 hours')").run();
      db.prepare("DELETE FROM refresh_tokens WHERE expires_at < datetime('now') OR revoked_at IS NOT NULL").run();
    } catch (err) {
      logger.error({ err }, 'Scheduled cleanup failed');
    }
  });

  // Start server
  httpServer.listen(env.PORT, () => {
    logger.info(`🚀 Builder Platform backend running on port ${env.PORT}`);
    logger.info(`   Environment: ${env.NODE_ENV}`);
    logger.info(`   CORS origin: ${env.CORS_ORIGIN}`);
  });

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down...');
    SSHConnectionPool.getInstance().disconnectAll();
    httpServer.close(() => {
      closeDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap().catch(err => {
  logger.error({ err }, 'Failed to start server');
  process.exit(1);
});
