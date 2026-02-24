import { create } from 'zustand';
import { MetricsSnapshot } from '../types/metrics.types';
import { METRICS_ROLLING_POINTS } from '../lib/constants';

interface MetricsState {
  snapshots: Record<string, MetricsSnapshot[]>;
  latest: Record<string, MetricsSnapshot>;
  connected: Record<string, boolean>;
  addSnapshot: (snap: MetricsSnapshot) => void;
  setConnected: (serverId: string, connected: boolean) => void;
  clearServer: (serverId: string) => void;
}

export const useMetricsStore = create<MetricsState>((set) => ({
  snapshots: {},
  latest: {},
  connected: {},

  addSnapshot: (snap) =>
    set((state) => {
      const prev = state.snapshots[snap.serverId] ?? [];
      const next = [...prev, snap].slice(-METRICS_ROLLING_POINTS);
      return {
        snapshots: { ...state.snapshots, [snap.serverId]: next },
        latest: { ...state.latest, [snap.serverId]: snap },
      };
    }),

  setConnected: (serverId, connected) =>
    set((state) => ({ connected: { ...state.connected, [serverId]: connected } })),

  clearServer: (serverId) =>
    set((state) => {
      const { [serverId]: _s, ...snapshots } = state.snapshots;
      const { [serverId]: _l, ...latest } = state.latest;
      const { [serverId]: _c, ...connected } = state.connected;
      return { snapshots, latest, connected };
    }),
}));
