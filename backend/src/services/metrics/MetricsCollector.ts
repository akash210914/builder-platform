import { MetricsSnapshot } from '../../types/metrics.types';
import { SSHConnectionPool } from '../ssh/SSHConnectionPool';
import { SSHCommandRunner } from '../ssh/SSHCommandRunner';
import { parseProcStat } from './CpuParser';
import { parseFreeM } from './MemoryParser';
import { parseDfH } from './DiskParser';
import { parseProcNetDev } from './NetworkParser';
import { getDb } from '../../db';

export class MetricsCollector {
  async collectAll(serverId: string): Promise<MetricsSnapshot> {
    const pool = SSHConnectionPool.getInstance();
    const client = await pool.getConnection(serverId);

    const t0 = Date.now();

    // Take first CPU + network snapshots in parallel
    const [stat1, net1] = await Promise.all([
      SSHCommandRunner.exec(client, 'cat /proc/stat'),
      SSHCommandRunner.exec(client, 'cat /proc/net/dev'),
    ]);

    // Wait 1 second for delta calculation
    await new Promise(r => setTimeout(r, 1000));

    const elapsed = Date.now() - t0;

    // Take second CPU + network snapshots, plus memory and disk simultaneously
    const [stat2, net2, memOut, diskOut] = await Promise.all([
      SSHCommandRunner.exec(client, 'cat /proc/stat'),
      SSHCommandRunner.exec(client, 'cat /proc/net/dev'),
      SSHCommandRunner.exec(client, 'free -m'),
      SSHCommandRunner.exec(client, 'df -h --output=target,size,used,pcent 2>/dev/null || df -h'),
    ]);

    const cpu = parseProcStat(stat1, stat2);
    const memory = parseFreeM(memOut);
    const disk = parseDfH(diskOut);
    const network = parseProcNetDev(net1, net2, elapsed);

    const snapshot: MetricsSnapshot = {
      serverId,
      timestamp: Date.now(),
      cpu,
      memory,
      disk,
      network,
    };

    // Persist to DB for history
    try {
      const db = getDb();
      db.prepare(
        'INSERT INTO metric_snapshots (server_id, cpu_json, memory_json, disk_json, network_json) VALUES (?, ?, ?, ?, ?)'
      ).run(
        serverId,
        JSON.stringify(cpu),
        JSON.stringify(memory),
        JSON.stringify(disk),
        JSON.stringify(network)
      );
    } catch {
      // Don't let DB write errors break the collection
    }

    return snapshot;
  }
}

export const metricsCollector = new MetricsCollector();
