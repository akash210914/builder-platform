import { Server } from 'socket.io';
import { IncomingMessage, ServerResponse } from 'http';
import * as http from 'http';
import { env } from '../config/env';
import { socketAuthMiddleware } from './authMiddleware';
import { initMetricsNamespace } from './metricsSocket';
import { initLogsNamespace } from './logsSocket';

export function initSockets(httpServer: http.Server<typeof IncomingMessage, typeof ServerResponse>): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  const metricsNs = io.of('/metrics');
  metricsNs.use(socketAuthMiddleware);
  initMetricsNamespace(metricsNs);

  const logsNs = io.of('/logs');
  logsNs.use(socketAuthMiddleware);
  initLogsNamespace(logsNs);

  return io;
}
