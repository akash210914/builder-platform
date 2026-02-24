import { create } from 'zustand';
import { ContainerInfo, ContainersSnapshot } from '../types/container.types';

interface ContainerState {
  containers: Record<string, ContainerInfo[]>;
  lastUpdate: Record<string, number>;
  setContainers: (snap: ContainersSnapshot) => void;
  clearServer: (serverId: string) => void;
}

export const useContainerStore = create<ContainerState>((set) => ({
  containers: {},
  lastUpdate: {},

  setContainers: (snap) =>
    set((state) => ({
      containers: { ...state.containers, [snap.serverId]: snap.containers },
      lastUpdate: { ...state.lastUpdate, [snap.serverId]: snap.timestamp },
    })),

  clearServer: (serverId) =>
    set((state) => {
      const { [serverId]: _c, ...containers } = state.containers;
      const { [serverId]: _l, ...lastUpdate } = state.lastUpdate;
      return { containers, lastUpdate };
    }),
}));
