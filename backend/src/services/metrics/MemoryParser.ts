import { MemorySnapshot } from '../../types/metrics.types';

export function parseFreeM(output: string): MemorySnapshot {
  const lines = output.split('\n');
  // Find the "Mem:" line
  const memLine = lines.find(l => l.startsWith('Mem:'));
  if (!memLine) {
    return { total_mb: 0, used_mb: 0, cached_mb: 0, free_mb: 0, used_percent: 0 };
  }

  // Format: Mem:   total  used  free  shared  buff/cache  available
  const parts = memLine.trim().split(/\s+/);
  const total_mb = parseInt(parts[1], 10) || 0;
  const used_mb = parseInt(parts[2], 10) || 0;
  const free_mb = parseInt(parts[3], 10) || 0;
  // buff/cache is at index 5
  const cached_mb = parseInt(parts[5], 10) || 0;
  const used_percent = total_mb > 0 ? Math.round((used_mb / total_mb) * 100 * 10) / 10 : 0;

  return { total_mb, used_mb, cached_mb, free_mb, used_percent };
}
