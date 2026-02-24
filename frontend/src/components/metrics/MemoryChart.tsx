import { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { MetricsSnapshot } from '@/types/metrics.types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { formatMB, formatPercent } from '@/lib/formatters';

interface Props { snapshots: MetricsSnapshot[] }

export function MemoryChart({ snapshots }: Props) {
  const data = useMemo(() => snapshots.map(s => ({
    time: new Date(s.timestamp).toLocaleTimeString(),
    used: s.memory.used_mb,
    cached: s.memory.cached_mb,
    free: s.memory.free_mb,
  })), [snapshots]);

  const latest = snapshots[snapshots.length - 1]?.memory;

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle>Memory</CardTitle>
          <span className={`text-sm font-semibold tabular-nums ${
            (latest?.used_percent ?? 0) > 90 ? 'text-red-400' :
            (latest?.used_percent ?? 0) > 75 ? 'text-yellow-400' : 'text-purple-400'
          }`}>
            {latest ? `${formatMB(latest.used_mb)} / ${formatMB(latest.total_mb)}` : '—'}
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={160}>
          <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#64748b' }} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={v => formatMB(v)} />
            <Tooltip
              contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: 6, fontSize: 12 }}
              formatter={(v: number, name: string) => [formatMB(v), name]}
            />
            <Area type="monotone" dataKey="used" stackId="1" stroke="#8b5cf6" fill="#8b5cf640" isAnimationActive={false} name="Used" />
            <Area type="monotone" dataKey="cached" stackId="1" stroke="#6d28d9" fill="#6d28d920" isAnimationActive={false} name="Cached" />
            <Area type="monotone" dataKey="free" stackId="1" stroke="#1e293b" fill="#1e293b60" isAnimationActive={false} name="Free" />
          </AreaChart>
        </ResponsiveContainer>
        {latest && (
          <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
            <span>Used <span className="text-purple-400">{formatPercent(latest.used_percent)}</span></span>
            <span>Cached <span className="text-foreground">{formatMB(latest.cached_mb)}</span></span>
            <span>Free <span className="text-foreground">{formatMB(latest.free_mb)}</span></span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
