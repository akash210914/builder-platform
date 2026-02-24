import { DiskPartition } from '../../types/metrics.types';

const SKIP_FS = /^(tmpfs|devtmpfs|udev|overlay|shm|cgroupfs|none|proc|sysfs|securityfs)/;

function parseSize(s: string): number {
  // Convert human-readable sizes (e.g. "54G", "1.2T", "500M") to GB
  const match = s.match(/^([\d.]+)([KMGTP]?)$/i);
  if (!match) return 0;
  const val = parseFloat(match[1]);
  const unit = match[2].toUpperCase();
  switch (unit) {
    case 'K': return val / (1024 * 1024);
    case 'M': return val / 1024;
    case 'G': return val;
    case 'T': return val * 1024;
    case 'P': return val * 1024 * 1024;
    default: return val / (1024 * 1024 * 1024); // bytes
  }
}

export function parseDfH(output: string): DiskPartition[] {
  const lines = output.split('\n').filter(l => l.trim() && !l.startsWith('Filesystem'));
  const partitions: DiskPartition[] = [];

  for (const line of lines) {
    const parts = line.trim().split(/\s+/);
    if (parts.length < 4) continue;

    // Format from: df -h --output=target,size,used,pcent
    // target size used pcent
    const mount = parts[0];
    const size_gb = parseSize(parts[1]);
    const used_gb = parseSize(parts[2]);
    const use_percent = parseInt(parts[3], 10) || 0;

    if (SKIP_FS.test(mount)) continue;
    if (size_gb === 0) continue;

    partitions.push({ mount, size_gb: Math.round(size_gb * 10) / 10, used_gb: Math.round(used_gb * 10) / 10, use_percent });
  }

  return partitions;
}
