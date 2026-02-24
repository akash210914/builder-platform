import { api } from './client';
import { ServerRecord } from '../types/api.types';

export const serversApi = {
  list: () => api.get<ServerRecord[]>('/servers').then(r => r.data),
  get: (id: number) => api.get<ServerRecord>(`/servers/${id}`).then(r => r.data),
  create: (data: unknown) => api.post<ServerRecord>('/servers', data).then(r => r.data),
  update: (id: number, data: unknown) => api.put<ServerRecord>(`/servers/${id}`, data).then(r => r.data),
  delete: (id: number) => api.delete(`/servers/${id}`),
  testConnection: (id: number) =>
    api.post<{ success: boolean; latency_ms: number; error?: string }>(`/servers/${id}/test-connection`).then(r => r.data),
};
