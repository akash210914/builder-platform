import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../stores/authStore';

let metricsSocket: Socket | null = null;
let logsSocket: Socket | null = null;

function getToken(): string {
  return useAuthStore.getState().accessToken ?? '';
}

export function getMetricsSocket(): Socket {
  if (!metricsSocket || !metricsSocket.connected) {
    metricsSocket?.disconnect();
    metricsSocket = io('/metrics', {
      auth: { token: getToken() },
      transports: ['websocket'],
      autoConnect: true,
    });
  }
  return metricsSocket;
}

export function getLogsSocket(): Socket {
  if (!logsSocket || !logsSocket.connected) {
    logsSocket?.disconnect();
    logsSocket = io('/logs', {
      auth: { token: getToken() },
      transports: ['websocket'],
      autoConnect: true,
    });
  }
  return logsSocket;
}

export function disconnectAll(): void {
  metricsSocket?.disconnect();
  logsSocket?.disconnect();
  metricsSocket = null;
  logsSocket = null;
}
