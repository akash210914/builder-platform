export type ContainerStatus = 'running' | 'exited' | 'paused' | 'restarting' | 'dead' | 'created' | 'removing';

export interface ContainerInfo {
  id: string;
  name: string;
  image: string;
  status: ContainerStatus;
  state: string;
  cpu_percent: number;
  mem_mb: number;
  mem_limit_mb: number;
  mem_percent: number;
  net_rx_mb: number;
  net_tx_mb: number;
  restarts: number;
  uptime: string;
}

export interface ContainersSnapshot {
  serverId: string;
  timestamp: number;
  containers: ContainerInfo[];
}
