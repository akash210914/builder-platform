import { ContainerInfo, ContainersSnapshot } from '../../types/container.types';
import { SSHConnectionPool } from '../ssh/SSHConnectionPool';
import { SSHCommandRunner } from '../ssh/SSHCommandRunner';
import { parseContainers } from './ContainerParser';
import { getDb } from '../../db';
import { logger } from '../../utils/logger';

const PS_FORMAT = '{"ID":"{{.ID}}","Names":"{{.Names}}","Image":"{{.Image}}","Status":"{{.Status}}","State":"{{.State}}","RunningFor":"{{.RunningFor}}"}';
const STATS_FORMAT = '{"Container":"{{.Container}}","Name":"{{.Name}}","CPUPerc":"{{.CPUPerc}}","MemUsage":"{{.MemUsage}}","MemPerc":"{{.MemPerc}}","NetIO":"{{.NetIO}}"}';

export class ContainerService {
  async getContainers(serverId: string): Promise<ContainerInfo[]> {
    const pool = SSHConnectionPool.getInstance();
    const client = await pool.getConnection(serverId);

    const [psOutput, statsOutput] = await Promise.all([
      SSHCommandRunner.exec(client, `docker ps -a --format '${PS_FORMAT}'`),
      SSHCommandRunner.exec(client, `docker stats --no-stream --format '${STATS_FORMAT}'`).catch(() => ''),
    ]);

    const containers = parseContainers(psOutput, statsOutput);

    // Persist snapshot
    try {
      const db = getDb();
      db.prepare(
        'INSERT INTO container_snapshots (server_id, containers_json) VALUES (?, ?)'
      ).run(serverId, JSON.stringify(containers));
    } catch {
      // ignore DB errors
    }

    return containers;
  }

  async getContainersSnapshot(serverId: string): Promise<ContainersSnapshot> {
    const containers = await this.getContainers(serverId);
    return { serverId, timestamp: Date.now(), containers };
  }
}

export const containerService = new ContainerService();

// Scheduler for container polling via socket.io
import { EventEmitter } from 'events';

class ContainerScheduler extends EventEmitter {
  private servers = new Map<string, { timer: ReturnType<typeof setInterval>; refCount: number; collecting: boolean }>();

  subscribe(serverId: string, intervalMs = 5000): void {
    const existing = this.servers.get(serverId);
    if (existing) {
      existing.refCount++;
      return;
    }

    const entry = { timer: null as unknown as ReturnType<typeof setInterval>, refCount: 1, collecting: false };
    this.servers.set(serverId, entry);

    const collect = async () => {
      if (entry.collecting) return;
      entry.collecting = true;
      try {
        const snap = await containerService.getContainersSnapshot(serverId);
        this.emit('snapshot', snap);
      } catch (err) {
        logger.error({ serverId, err }, 'Container collection failed');
        this.emit('error', serverId, err);
      } finally {
        entry.collecting = false;
      }
    };

    collect();
    entry.timer = setInterval(collect, intervalMs);
  }

  unsubscribe(serverId: string): void {
    const entry = this.servers.get(serverId);
    if (!entry) return;
    entry.refCount--;
    if (entry.refCount <= 0) {
      clearInterval(entry.timer);
      this.servers.delete(serverId);
    }
  }
}

export const containerScheduler = new ContainerScheduler();
