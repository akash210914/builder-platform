import { Namespace } from 'socket.io';
import { metricsScheduler } from '../services/metrics/MetricsScheduler';
import { containerScheduler } from '../services/containers/ContainerService';
import { MetricsSnapshot } from '../types/metrics.types';
import { ContainersSnapshot } from '../types/container.types';
import { logger } from '../utils/logger';

export function initMetricsNamespace(ns: Namespace): void {
  // Forward scheduler events to socket rooms
  metricsScheduler.on('snapshot', (snap: MetricsSnapshot) => {
    ns.to(`server:${snap.serverId}`).emit('metrics_snapshot', snap);
  });

  metricsScheduler.on('error', (serverId: string, err: unknown) => {
    ns.to(`server:${serverId}`).emit('metrics_error', {
      serverId,
      code: 'COLLECTION_FAILED',
      message: (err as Error)?.message ?? 'Unknown error',
    });
  });

  containerScheduler.on('snapshot', (snap: ContainersSnapshot) => {
    ns.to(`server:${snap.serverId}`).emit('containers_snapshot', snap);
  });

  containerScheduler.on('error', (serverId: string, err: unknown) => {
    ns.to(`server:${serverId}`).emit('metrics_error', {
      serverId,
      code: 'CONTAINER_COLLECTION_FAILED',
      message: (err as Error)?.message ?? 'Unknown error',
    });
  });

  ns.on('connection', (socket) => {
    logger.debug({ socketId: socket.id }, 'Metrics socket connected');

    socket.on('subscribe_metrics', ({ serverId, intervalMs }: { serverId: string; intervalMs?: number }) => {
      socket.join(`server:${serverId}`);
      metricsScheduler.subscribe(serverId, intervalMs);
      logger.debug({ socketId: socket.id, serverId }, 'Subscribed to metrics');
    });

    socket.on('unsubscribe_metrics', ({ serverId }: { serverId: string }) => {
      socket.leave(`server:${serverId}`);
      metricsScheduler.unsubscribe(serverId);
    });

    socket.on('subscribe_containers', ({ serverId, intervalMs }: { serverId: string; intervalMs?: number }) => {
      socket.join(`server:${serverId}`);
      containerScheduler.subscribe(serverId, intervalMs);
    });

    socket.on('unsubscribe_containers', ({ serverId }: { serverId: string }) => {
      socket.leave(`server:${serverId}`);
      containerScheduler.unsubscribe(serverId);
    });

    socket.on('disconnect', () => {
      logger.debug({ socketId: socket.id }, 'Metrics socket disconnected');
      // Clean up rooms — socket.io auto-removes from rooms on disconnect,
      // but we need to decrement refcounts in schedulers.
      // We track which servers this socket was subscribed to via rooms.
      for (const room of socket.rooms) {
        if (room.startsWith('server:')) {
          const serverId = room.slice(7);
          // Only stop if this was the last subscriber
          const roomSize = ns.adapter.rooms.get(room)?.size ?? 0;
          if (roomSize === 0) {
            metricsScheduler.unsubscribe(serverId);
            containerScheduler.unsubscribe(serverId);
          }
        }
      }
    });
  });
}
