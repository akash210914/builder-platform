import { cn } from '@/lib/utils';

interface MetricCardProps {
  label: string;
  value: string;
  subtext?: string;
  status?: 'ok' | 'warn' | 'critical';
  className?: string;
}

export function MetricCard({ label, value, subtext, status = 'ok', className }: MetricCardProps) {
  return (
    <div className={cn('rounded-lg border bg-card p-4', className)}>
      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{label}</p>
      <p className={cn(
        'text-2xl font-semibold tabular-nums',
        status === 'warn' && 'text-yellow-400',
        status === 'critical' && 'text-red-400',
        status === 'ok' && 'text-foreground',
      )}>{value}</p>
      {subtext && <p className="text-xs text-muted-foreground mt-1">{subtext}</p>}
    </div>
  );
}
