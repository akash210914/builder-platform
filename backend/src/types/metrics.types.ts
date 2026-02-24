export interface CpuCore {
  id: number;
  percent: number;
}

export interface CpuSnapshot {
  average: number;
  cores: CpuCore[];
}

export interface MemorySnapshot {
  total_mb: number;
  used_mb: number;
  cached_mb: number;
  free_mb: number;
  used_percent: number;
}

export interface DiskPartition {
  mount: string;
  size_gb: number;
  used_gb: number;
  use_percent: number;
}

export interface NetworkInterface {
  iface: string;
  rx_bytes_per_sec: number;
  tx_bytes_per_sec: number;
}

export interface MetricsSnapshot {
  serverId: string;
  timestamp: number;
  cpu: CpuSnapshot;
  memory: MemorySnapshot;
  disk: DiskPartition[];
  network: NetworkInterface[];
}
