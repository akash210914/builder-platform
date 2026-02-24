import { Client, ConnectConfig } from 'ssh2';
import { logger } from '../../utils/logger';
import { EventEmitter } from 'events';

export interface SSHConnectOptions {
  host: string;
  port: number;
  username: string;
  privateKey?: string;
  password?: string;
  passphrase?: string;
}

type ConnectionStatus = 'connecting' | 'ready' | 'error' | 'closed';

interface PoolEntry {
  client: Client;
  status: ConnectionStatus;
  lastUsed: Date;
  reconnectTimer?: ReturnType<typeof setTimeout>;
  reconnectAttempts: number;
}

export class SSHConnectionPool extends EventEmitter {
  private static instance: SSHConnectionPool;
  private pool = new Map<string, PoolEntry>();
  private optionsCache = new Map<string, SSHConnectOptions>();

  static getInstance(): SSHConnectionPool {
    if (!SSHConnectionPool.instance) {
      SSHConnectionPool.instance = new SSHConnectionPool();
    }
    return SSHConnectionPool.instance;
  }

  async getConnection(serverId: string, options?: SSHConnectOptions): Promise<Client> {
    const entry = this.pool.get(serverId);

    if (entry?.status === 'ready') {
      entry.lastUsed = new Date();
      return entry.client;
    }

    if (options) {
      this.optionsCache.set(serverId, options);
    }

    const opts = this.optionsCache.get(serverId);
    if (!opts) {
      throw new Error(`No SSH options for server ${serverId}. Provide options on first connect.`);
    }

    return this.connect(serverId, opts);
  }

  private connect(serverId: string, options: SSHConnectOptions): Promise<Client> {
    return new Promise((resolve, reject) => {
      const client = new Client();

      const entry: PoolEntry = {
        client,
        status: 'connecting',
        lastUsed: new Date(),
        reconnectAttempts: this.pool.get(serverId)?.reconnectAttempts ?? 0,
      };
      this.pool.set(serverId, entry);

      const connectConfig: ConnectConfig = {
        host: options.host,
        port: options.port,
        username: options.username,
        readyTimeout: 30000,
        keepaliveInterval: 10000,
        keepaliveCountMax: 3,
      };

      if (options.privateKey) {
        connectConfig.privateKey = options.privateKey;
        if (options.passphrase) connectConfig.passphrase = options.passphrase;
      } else if (options.password) {
        connectConfig.password = options.password;
      }

      client.on('ready', () => {
        entry.status = 'ready';
        entry.reconnectAttempts = 0;
        logger.info({ serverId, host: options.host }, 'SSH connection established');
        this.emit('connected', serverId);
        resolve(client);
      });

      client.on('error', (err) => {
        entry.status = 'error';
        logger.error({ serverId, err: err.message }, 'SSH connection error');
        this.emit('error', serverId, err);
        if (entry.status === 'connecting') {
          reject(err);
        } else {
          this.scheduleReconnect(serverId);
        }
      });

      client.on('close', () => {
        entry.status = 'closed';
        logger.warn({ serverId }, 'SSH connection closed');
        this.emit('disconnected', serverId);
        this.scheduleReconnect(serverId);
      });

      client.connect(connectConfig);
    });
  }

  private scheduleReconnect(serverId: string): void {
    const entry = this.pool.get(serverId);
    if (!entry) return;

    if (entry.reconnectTimer) return; // already scheduled

    const delay = Math.min(1000 * Math.pow(2, entry.reconnectAttempts), 30000); // up to 30s
    entry.reconnectAttempts++;

    logger.info({ serverId, delay, attempt: entry.reconnectAttempts }, 'Scheduling SSH reconnect');

    entry.reconnectTimer = setTimeout(async () => {
      if (entry.reconnectTimer) {
        delete entry.reconnectTimer;
      }
      const opts = this.optionsCache.get(serverId);
      if (!opts) return;

      try {
        entry.client.destroy();
        await this.connect(serverId, opts);
      } catch (err) {
        logger.error({ serverId, err }, 'SSH reconnect failed');
      }
    }, delay);
  }

  disconnect(serverId: string): void {
    const entry = this.pool.get(serverId);
    if (!entry) return;

    if (entry.reconnectTimer) clearTimeout(entry.reconnectTimer);
    entry.client.destroy();
    this.pool.delete(serverId);
    this.optionsCache.delete(serverId);
    logger.info({ serverId }, 'SSH connection disconnected and removed from pool');
  }

  getStatus(serverId: string): ConnectionStatus | 'not_found' {
    return this.pool.get(serverId)?.status ?? 'not_found';
  }

  disconnectAll(): void {
    for (const serverId of this.pool.keys()) {
      this.disconnect(serverId);
    }
  }
}
