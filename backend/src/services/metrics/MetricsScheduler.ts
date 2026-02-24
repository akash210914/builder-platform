import { EventEmitter } from 'events';
import { MetricsSnapshot } from '../../types/metrics.types';
import { metricsCollector } from './MetricsCollector';
import { logger } from '../../utils/logger';

interface SchedulerEntry {
  intervalMs: number;
  timer: ReturnType<typeof setInterval> | null;
  refCount: number;
  collecting: boolean;
}

class MetricsScheduler extends EventEmitter {
  private servers = new Map<string, SchedulerEntry>();

  subscribe(serverId: string, intervalMs = 3000): void {
    const existing = this.servers.get(serverId);
    if (existing) {
      existing.refCount++;
      logger.debug({ serverId, refCount: existing.refCount }, 'Metrics subscriber added');
      return;
    }

    const entry: SchedulerEntry = {
      intervalMs,
      timer: null,
      refCount: 1,
      collecting: false,
    };
    this.servers.set(serverId, entry);

    this.startPolling(serverId, entry);
    logger.info({ serverId, intervalMs }, 'Started metrics polling');
  }

  unsubscribe(serverId: string): void {
    const entry = this.servers.get(serverId);
    if (!entry) return;

    entry.refCount--;
    logger.debug({ serverId, refCount: entry.refCount }, 'Metrics subscriber removed');

    if (entry.refCount <= 0) {
      this.stopPolling(serverId);
    }
  }

  private startPolling(serverId: string, entry: SchedulerEntry): void {
    // Collect immediately on first subscribe
    this.collect(serverId, entry);

    entry.timer = setInterval(() => {
      this.collect(serverId, entry);
    }, entry.intervalMs);
  }

  private stopPolling(serverId: string): void {
    const entry = this.servers.get(serverId);
    if (!entry) return;
    if (entry.timer) clearInterval(entry.timer);
    this.servers.delete(serverId);
    logger.info({ serverId }, 'Stopped metrics polling');
  }

  private async collect(serverId: string, entry: SchedulerEntry): Promise<void> {
    if (entry.collecting) return; // skip if previous collection still running
    entry.collecting = true;

    try {
      const snapshot = await metricsCollector.collectAll(serverId);
      this.emit('snapshot', snapshot);
    } catch (err) {
      logger.error({ serverId, err }, 'Metrics collection failed');
      this.emit('error', serverId, err);
    } finally {
      entry.collecting = false;
    }
  }

  isPolling(serverId: string): boolean {
    return this.servers.has(serverId);
  }

  getRefCount(serverId: string): number {
    return this.servers.get(serverId)?.refCount ?? 0;
  }
}

export const metricsScheduler = new MetricsScheduler();

// Emit typed events
export interface MetricsScheduler {
  on(event: 'snapshot', listener: (snapshot: MetricsSnapshot) => void): this;
  on(event: 'error', listener: (serverId: string, err: unknown) => void): this;
  emit(event: 'snapshot', snapshot: MetricsSnapshot): boolean;
  emit(event: 'error', serverId: string, err: unknown): boolean;
}
