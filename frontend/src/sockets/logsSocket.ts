import { useEffect } from 'react';
import { LogLine } from '../types/log.types';
import { useLogsStore } from '../stores/logsStore';
import { getLogsSocket } from './socketClient';

export function useLogsSubscription(
  serverId: string | null,
  containerId: string | null,
  containerName: string | null,
  tail = 100
): void {
  const addLine = useLogsStore(s => s.addLine);

  useEffect(() => {
    if (!serverId || !containerId || !containerName) return;

    const socket = getLogsSocket();

    socket.emit('start_log_stream', { serverId, containerId, containerName, tail });

    const onLine = (line: LogLine) => addLine(line);
    socket.on('log_line', onLine);

    return () => {
      socket.emit('stop_log_stream', { serverId, containerId });
      socket.off('log_line', onLine);
    };
  }, [serverId, containerId, containerName, tail, addLine]);
}
