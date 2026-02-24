import { NetworkInterface } from '../../types/metrics.types';

const SKIP_IFACE = /^(lo|docker\d+|br-|veth)/;

interface NetDevLine {
  iface: string;
  rx_bytes: number;
  tx_bytes: number;
}

function parseNetDev(raw: string): NetDevLine[] {
  const lines = raw.split('\n').filter(l => l.includes(':'));
  return lines.map(line => {
    const [ifacePart, rest] = line.split(':');
    const iface = ifacePart.trim();
    const parts = rest.trim().split(/\s+/);
    return {
      iface,
      rx_bytes: parseInt(parts[0], 10) || 0,
      tx_bytes: parseInt(parts[8], 10) || 0,
    };
  });
}

export function parseProcNetDev(
  snapshot1: string,
  snapshot2: string,
  elapsedMs: number
): NetworkInterface[] {
  const s1 = parseNetDev(snapshot1);
  const s2 = parseNetDev(snapshot2);
  const map1 = new Map(s1.map(i => [i.iface, i]));
  const elapsedSec = elapsedMs / 1000;

  return s2
    .filter(i => !SKIP_IFACE.test(i.iface))
    .map(i => {
      const prev = map1.get(i.iface);
      if (!prev || elapsedSec === 0) return { iface: i.iface, rx_bytes_per_sec: 0, tx_bytes_per_sec: 0 };
      return {
        iface: i.iface,
        rx_bytes_per_sec: Math.max(0, Math.round((i.rx_bytes - prev.rx_bytes) / elapsedSec)),
        tx_bytes_per_sec: Math.max(0, Math.round((i.tx_bytes - prev.tx_bytes) / elapsedSec)),
      };
    })
    .filter(i => i.rx_bytes_per_sec >= 0);
}
