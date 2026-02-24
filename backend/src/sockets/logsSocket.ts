import { Namespace } from 'socket.io';
import { logStreamer } from '../services/logs/LogStreamer';
import { LogLine } from '../types/log.types';
import { logger } from '../utils/logger';

export function initLogsNamespace(ns: Namespace): void {
  logStreamer.on('line', (line: LogLine) => {
    ns.to(`logs:${line.serverId}:${line.containerId}`).emit('log_line', line);
  });

  logStreamer.on('ready', (serverId: string, containerId: string) => {
    ns.to(`logs:${serverId}:${containerId}`).emit('log_stream_ready', { serverId, containerId });
  });

  logStreamer.on('error', (serverId: string, containerId: string, message: string) => {
    ns.to(`logs:${serverId}:${containerId}`).emit('log_stream_error', {
      serverId, containerId, code: 'STREAM_ERROR', message,
    });
  });

  logStreamer.on('ended', (serverId: string, containerId: string, reason: string) => {
    ns.to(`logs:${serverId}:${containerId}`).emit('log_stream_ended', {
      serverId, containerId, reason,
    });
  });

  ns.on('connection', (socket) => {
    logger.debug({ socketId: socket.id }, 'Logs socket connected');

    socket.on('start_log_stream', async ({
      serverId,
      containerId,
      containerName,
      tail = 100,
    }: {
      serverId: string;
      containerId: string;
      containerName: string;
      tail?: number;
    }) => {
      const room = `logs:${serverId}:${containerId}`;
      socket.join(room);

      try {
        await logStreamer.startStream(serverId, containerId, containerName, tail);
      } catch (err) {
        socket.emit('log_stream_error', {
          serverId,
          containerId,
          code: 'START_FAILED',
          message: (err as Error).message,
        });
      }
    });

    socket.on('stop_log_stream', ({ serverId, containerId }: { serverId: string; containerId: string }) => {
      const room = `logs:${serverId}:${containerId}`;
      socket.leave(room);

      const roomSize = ns.adapter.rooms.get(room)?.size ?? 0;
      if (roomSize === 0) {
        logStreamer.stopStream(serverId, containerId);
      }
    });

    socket.on('disconnect', () => {
      logger.debug({ socketId: socket.id }, 'Logs socket disconnected');
    });
  });
}
