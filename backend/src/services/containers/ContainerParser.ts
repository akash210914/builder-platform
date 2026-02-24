import { ContainerInfo, ContainerStatus } from '../../types/container.types';

interface DockerPsRow {
  ID: string;
  Names: string;
  Image: string;
  Status: string;
  State: string;
  RunningFor: string;
}

interface DockerStatsRow {
  Container: string;
  Name: string;
  CPUPerc: string;
  MemUsage: string;
  MemPerc: string;
  NetIO: string;
}

function parsePercent(s: string): number {
  return parseFloat(s.replace('%', '')) || 0;
}

function parseMemUsage(s: string): { used: number; limit: number } {
  // e.g. "1.5GiB / 3.8GiB" or "512MiB / 2GiB"
  const parts = s.split('/').map(p => p.trim());
  return { used: parseToMB(parts[0]), limit: parseToMB(parts[1] ?? '0') };
}

function parseToMB(s: string): number {
  const m = s.match(/([\d.]+)\s*(GiB|MiB|KiB|GB|MB|KB|B)/i);
  if (!m) return 0;
  const v = parseFloat(m[1]);
  const u = m[2].toLowerCase();
  if (u.includes('g')) return v * 1024;
  if (u.includes('m')) return v;
  if (u.includes('k')) return v / 1024;
  return v / (1024 * 1024);
}

function parseNetIO(s: string): { rx: number; tx: number } {
  // e.g. "1.2MB / 456kB"
  const parts = s.split('/').map(p => p.trim());
  return { rx: parseToMB(parts[0] ?? '0'), tx: parseToMB(parts[1] ?? '0') };
}

function normalizeStatus(s: string): ContainerStatus {
  const lower = s.toLowerCase();
  if (lower.includes('running') || lower.startsWith('up')) return 'running';
  if (lower.includes('exited')) return 'exited';
  if (lower.includes('paused')) return 'paused';
  if (lower.includes('restarting')) return 'restarting';
  if (lower.includes('dead')) return 'dead';
  if (lower.includes('created')) return 'created';
  if (lower.includes('removing')) return 'removing';
  return 'exited';
}

export function parseContainers(psOutput: string, statsOutput: string): ContainerInfo[] {
  const psRows: DockerPsRow[] = psOutput
    .split('\n')
    .filter(l => l.trim())
    .map(l => {
      try { return JSON.parse(l); } catch { return null; }
    })
    .filter(Boolean) as DockerPsRow[];

  const statsRows: DockerStatsRow[] = statsOutput
    .split('\n')
    .filter(l => l.trim())
    .map(l => {
      try { return JSON.parse(l); } catch { return null; }
    })
    .filter(Boolean) as DockerStatsRow[];

  const statsMap = new Map(statsRows.map(s => [s.Container.slice(0, 12), s]));

  return psRows.map(row => {
    const stats = statsMap.get(row.ID.slice(0, 12));
    const mem = stats ? parseMemUsage(stats.MemUsage) : { used: 0, limit: 0 };
    const net = stats ? parseNetIO(stats.NetIO) : { rx: 0, tx: 0 };

    // Count restarts from Status text like "Exited (0) 2 hours ago" or running containers show restart count
    const restartMatch = row.Status.match(/\((\d+)\)/);
    const restarts = restartMatch ? parseInt(restartMatch[1], 10) : 0;

    return {
      id: row.ID,
      name: row.Names.replace(/^\//, ''),
      image: row.Image,
      status: normalizeStatus(row.State || row.Status),
      state: row.State || 'unknown',
      cpu_percent: stats ? parsePercent(stats.CPUPerc) : 0,
      mem_mb: Math.round(mem.used * 10) / 10,
      mem_limit_mb: Math.round(mem.limit * 10) / 10,
      mem_percent: stats ? parsePercent(stats.MemPerc) : 0,
      net_rx_mb: Math.round(net.rx * 100) / 100,
      net_tx_mb: Math.round(net.tx * 100) / 100,
      restarts,
      uptime: row.RunningFor || row.Status,
    };
  });
}
