import { ContainerInfo } from '@/types/container.types';
import { ContainerStatusBadge } from './ContainerStatusBadge';
import { cn } from '@/lib/utils';
import { formatMB, formatPercent } from '@/lib/formatters';

interface Props {
  container: ContainerInfo;
  onSelectLogs?: (container: ContainerInfo) => void;
}

export function ContainerCard({ container, onSelectLogs }: Props) {
  const isRunning = container.status === 'running';

  return (
    <div
      className={cn(
        'rounded-lg border bg-card p-4 space-y-3 transition-colors',
        isRunning ? 'border-border' : 'border-red-900/50 bg-red-950/10',
        onSelectLogs && isRunning && 'cursor-pointer hover:border-blue-700/50 hover:bg-blue-950/10'
      )}
      onClick={() => isRunning && onSelectLogs?.(container)}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{container.name}</p>
          <p className="text-xs text-muted-foreground truncate mt-0.5">{container.image}</p>
        </div>
        <ContainerStatusBadge status={container.status} />
      </div>

      {isRunning && (
        <div className="space-y-2">
          {/* CPU */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">CPU</span>
              <span className="tabular-nums">{formatPercent(container.cpu_percent)}</span>
            </div>
            <div className="w-full bg-secondary rounded-full h-1 overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-500 transition-all duration-500"
                style={{ width: `${Math.min(container.cpu_percent, 100)}%` }}
              />
            </div>
          </div>

          {/* Memory */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Memory</span>
              <span className="tabular-nums">{formatMB(container.mem_mb)} / {formatMB(container.mem_limit_mb)}</span>
            </div>
            <div className="w-full bg-secondary rounded-full h-1 overflow-hidden">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-500',
                  container.mem_percent > 85 ? 'bg-red-500' : container.mem_percent > 70 ? 'bg-yellow-500' : 'bg-purple-500'
                )}
                style={{ width: `${Math.min(container.mem_percent, 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{container.uptime}</span>
        {container.restarts > 0 && (
          <span className="text-yellow-500">↻ {container.restarts} restart{container.restarts !== 1 ? 's' : ''}</span>
        )}
      </div>
    </div>
  );
}
