import { ContainerInfo } from '@/types/container.types';
import { ContainerCard } from './ContainerCard';

interface Props {
  containers: ContainerInfo[];
  onSelectLogs?: (container: ContainerInfo) => void;
}

export function ContainerGrid({ containers, onSelectLogs }: Props) {
  const sorted = [...containers].sort((a, b) => {
    const order: Record<string, number> = { running: 0, restarting: 1, paused: 2, created: 3, exited: 4, dead: 5, removing: 6 };
    return (order[a.status] ?? 9) - (order[b.status] ?? 9);
  });

  if (containers.length === 0) {
    return (
      <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">
        No containers found
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
      {sorted.map(c => (
        <ContainerCard key={c.id} container={c} onSelectLogs={onSelectLogs} />
      ))}
    </div>
  );
}
