import { useState, useEffect } from 'react';
import { Wifi, WifiOff, ChevronDown, RefreshCw } from 'lucide-react';
import { useMetricsStore } from '@/stores/metricsStore';
import { useContainerStore } from '@/stores/containerStore';
import { useMetricsSubscription } from '@/sockets/metricsSocket';
import { CpuChart } from '@/components/metrics/CpuChart';
import { MemoryChart } from '@/components/metrics/MemoryChart';
import { DiskChart } from '@/components/metrics/DiskChart';
import { NetworkChart } from '@/components/metrics/NetworkChart';
import { MetricCard } from '@/components/metrics/MetricCard';
import { ContainerGrid } from '@/components/containers/ContainerGrid';
import { LogViewer } from '@/components/logs/LogViewer';
import { serversApi } from '@/api/servers.api';
import { ServerRecord } from '@/types/api.types';
import { ContainerInfo } from '@/types/container.types';
import { formatPercent, formatMB } from '@/lib/formatters';

export function MonitoringPage() {
  const [servers, setServers] = useState<ServerRecord[]>([]);
  const [selectedServerId, setSelectedServerId] = useState<string | null>(null);
  const [selectedContainer, setSelectedContainer] = useState<ContainerInfo | null>(null);
  const [loadingServers, setLoadingServers] = useState(true);

  const snapshots = useMetricsStore(s => selectedServerId ? (s.snapshots[selectedServerId] ?? []) : []);
  const latest = useMetricsStore(s => selectedServerId ? s.latest[selectedServerId] : undefined);
  const connected = useMetricsStore(s => selectedServerId ? (s.connected[selectedServerId] ?? false) : false);
  const containers = useContainerStore(s => selectedServerId ? (s.containers[selectedServerId] ?? []) : []);

  useMetricsSubscription(selectedServerId);

  useEffect(() => {
    serversApi.list().then(list => {
      setServers(list.filter(s => s.is_active));
      if (list.length > 0) setSelectedServerId(String(list[0].id));
      setLoadingServers(false);
    }).catch(() => setLoadingServers(false));
  }, []);

  const cpuStatus = (latest?.cpu.average ?? 0) > 85 ? 'critical' : (latest?.cpu.average ?? 0) > 70 ? 'warn' : 'ok';
  const memStatus = (latest?.memory.used_percent ?? 0) > 90 ? 'critical' : (latest?.memory.used_percent ?? 0) > 75 ? 'warn' : 'ok';

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Monitoring</h1>
          <p className="text-sm text-muted-foreground">Real-time server metrics and logs</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Server selector */}
          <select
            value={selectedServerId ?? ''}
            onChange={e => { setSelectedServerId(e.target.value); setSelectedContainer(null); }}
            className="h-9 text-sm rounded-md border border-input bg-background px-3 text-foreground"
          >
            {loadingServers && <option value="">Loading...</option>}
            {servers.map(s => (
              <option key={s.id} value={String(s.id)}>
                {s.name} ({s.environment})
              </option>
            ))}
            {!loadingServers && servers.length === 0 && <option value="">No servers</option>}
          </select>

          {/* Connection indicator */}
          <div className="flex items-center gap-1.5 text-xs">
            {connected
              ? <><Wifi className="w-3.5 h-3.5 text-green-400" /><span className="text-green-400">Live</span></>
              : <><WifiOff className="w-3.5 h-3.5 text-red-400" /><span className="text-red-400">Disconnected</span></>
            }
          </div>
        </div>
      </div>

      {!selectedServerId ? (
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          <div className="text-center space-y-2">
            <p>No servers configured</p>
            <p className="text-sm">Go to Settings → Servers to add your NOVUS server</p>
          </div>
        </div>
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              label="CPU"
              value={latest ? formatPercent(latest.cpu.average) : '—'}
              subtext={`${latest?.cpu.cores.length ?? 0} cores`}
              status={cpuStatus}
            />
            <MetricCard
              label="Memory"
              value={latest ? formatPercent(latest.memory.used_percent) : '—'}
              subtext={latest ? `${formatMB(latest.memory.used_mb)} / ${formatMB(latest.memory.total_mb)}` : ''}
              status={memStatus}
            />
            <MetricCard
              label="Containers"
              value={String(containers.length)}
              subtext={`${containers.filter(c => c.status === 'running').length} running`}
              status={containers.some(c => c.status === 'restarting') ? 'warn' : 'ok'}
            />
            <MetricCard
              label="Disk (root)"
              value={latest?.disk[0] ? `${latest.disk[0].use_percent}%` : '—'}
              subtext={latest?.disk[0] ? `${latest.disk[0].used_gb}GB / ${latest.disk[0].size_gb}GB` : ''}
              status={(latest?.disk[0]?.use_percent ?? 0) > 85 ? 'critical' : (latest?.disk[0]?.use_percent ?? 0) > 70 ? 'warn' : 'ok'}
            />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <CpuChart snapshots={snapshots} />
            <MemoryChart snapshots={snapshots} />
            <NetworkChart snapshots={snapshots} />
            <DiskChart partitions={latest?.disk ?? []} />
          </div>

          {/* Containers */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold">Containers</h2>
            <p className="text-xs text-muted-foreground">Click a running container to view logs</p>
            <ContainerGrid containers={containers} onSelectLogs={setSelectedContainer} />
          </div>

          {/* Log viewer (shown when container selected) */}
          {selectedContainer && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Logs — {selectedContainer.name}</h2>
                <button
                  onClick={() => setSelectedContainer(null)}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  Close
                </button>
              </div>
              <div className="h-[480px]">
                <LogViewer
                  serverId={selectedServerId}
                  containerId={selectedContainer.id}
                  containerName={selectedContainer.name}
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
