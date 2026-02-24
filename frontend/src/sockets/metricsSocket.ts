import { useEffect } from 'react';
import { MetricsSnapshot } from '../types/metrics.types';
import { ContainersSnapshot } from '../types/container.types';
import { useMetricsStore } from '../stores/metricsStore';
import { useContainerStore } from '../stores/containerStore';
import { getMetricsSocket } from './socketClient';

export function useMetricsSubscription(serverId: string | null): void {
  const addSnapshot = useMetricsStore(s => s.addSnapshot);
  const setConnected = useMetricsStore(s => s.setConnected);
  const setContainers = useContainerStore(s => s.setContainers);

  useEffect(() => {
    if (!serverId) return;

    const socket = getMetricsSocket();

    socket.emit('subscribe_metrics', { serverId });
    socket.emit('subscribe_containers', { serverId });
    setConnected(serverId, socket.connected);

    const onMetrics = (snap: MetricsSnapshot) => addSnapshot(snap);
    const onContainers = (snap: ContainersSnapshot) => setContainers(snap);
    const onConnect = () => setConnected(serverId, true);
    const onDisconnect = () => setConnected(serverId, false);

    socket.on('metrics_snapshot', onMetrics);
    socket.on('containers_snapshot', onContainers);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);

    return () => {
      socket.emit('unsubscribe_metrics', { serverId });
      socket.emit('unsubscribe_containers', { serverId });
      socket.off('metrics_snapshot', onMetrics);
      socket.off('containers_snapshot', onContainers);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, [serverId, addSnapshot, setConnected, setContainers]);
}
