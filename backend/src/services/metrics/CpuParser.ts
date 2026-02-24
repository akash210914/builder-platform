import { CpuSnapshot } from '../../types/metrics.types';

interface ProcStatLine {
  label: string;
  user: number;
  nice: number;
  system: number;
  idle: number;
  iowait: number;
  irq: number;
  softirq: number;
  steal: number;
}

function parseStatLine(line: string): ProcStatLine | null {
  const parts = line.trim().split(/\s+/);
  if (!parts[0].startsWith('cpu')) return null;
  return {
    label: parts[0],
    user: parseInt(parts[1], 10) || 0,
    nice: parseInt(parts[2], 10) || 0,
    system: parseInt(parts[3], 10) || 0,
    idle: parseInt(parts[4], 10) || 0,
    iowait: parseInt(parts[5], 10) || 0,
    irq: parseInt(parts[6], 10) || 0,
    softirq: parseInt(parts[7], 10) || 0,
    steal: parseInt(parts[8], 10) || 0,
  };
}

function calcPercent(s1: ProcStatLine, s2: ProcStatLine): number {
  const idle1 = s1.idle + s1.iowait;
  const idle2 = s2.idle + s2.iowait;
  const total1 = s1.user + s1.nice + s1.system + idle1 + s1.irq + s1.softirq + s1.steal;
  const total2 = s2.user + s2.nice + s2.system + idle2 + s2.irq + s2.softirq + s2.steal;
  const totalDelta = total2 - total1;
  const idleDelta = idle2 - idle1;
  if (totalDelta === 0) return 0;
  return Math.round(((totalDelta - idleDelta) / totalDelta) * 100 * 10) / 10;
}

export function parseProcStat(snapshot1: string, snapshot2: string): CpuSnapshot {
  const lines1 = snapshot1.split('\n').map(parseStatLine).filter(Boolean) as ProcStatLine[];
  const lines2 = snapshot2.split('\n').map(parseStatLine).filter(Boolean) as ProcStatLine[];

  const map1 = new Map(lines1.map(l => [l.label, l]));
  const map2 = new Map(lines2.map(l => [l.label, l]));

  const cores = [];
  let coreIndex = 0;

  for (const [label, s2] of map2) {
    if (label === 'cpu') continue; // skip the aggregate
    const s1 = map1.get(label);
    if (!s1) continue;
    cores.push({ id: coreIndex++, percent: calcPercent(s1, s2) });
  }

  const avgS1 = map1.get('cpu');
  const avgS2 = map2.get('cpu');
  const average = avgS1 && avgS2 ? calcPercent(avgS1, avgS2) : (cores.length > 0 ? cores.reduce((a, c) => a + c.percent, 0) / cores.length : 0);

  return { average: Math.round(average * 10) / 10, cores };
}
