import { cn } from '@/lib/utils';
import { ContainerStatus } from '@/types/container.types';

const STATUS_CONFIG: Record<ContainerStatus, { dot: string; label: string }> = {
  running:    { dot: 'bg-green-400',  label: 'Running' },
  exited:     { dot: 'bg-red-500',    label: 'Exited' },
  paused:     { dot: 'bg-yellow-400', label: 'Paused' },
  restarting: { dot: 'bg-blue-400 animate-pulse', label: 'Restarting' },
  dead:       { dot: 'bg-red-700',    label: 'Dead' },
  created:    { dot: 'bg-gray-400',   label: 'Created' },
  removing:   { dot: 'bg-orange-400', label: 'Removing' },
};

export function ContainerStatusBadge({ status }: { status: ContainerStatus }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.exited;
  return (
    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <span className={cn('w-2 h-2 rounded-full flex-shrink-0', cfg.dot)} />
      {cfg.label}
    </span>
  );
}
