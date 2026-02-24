import { api } from './client';
import { MetricsSnapshot } from '../types/metrics.types';

export const metricsApi = {
  getLatest: (serverId: string) =>
    api.get<MetricsSnapshot>(`/metrics/${serverId}/latest`).then(r => r.data),
  getHistory: (serverId: string, params?: { from?: string; to?: string; resolution?: string }) =>
    api.get<MetricsSnapshot[]>(`/metrics/${serverId}/history`, { params }).then(r => r.data),
};
