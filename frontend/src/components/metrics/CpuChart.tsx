import { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { MetricsSnapshot } from '@/types/metrics.types';
import { CHART_COLORS } from '@/lib/constants';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { formatPercent } from '@/lib/formatters';

interface Props { snapshots: MetricsSnapshot[] }

export function CpuChart({ snapshots }: Props) {
  const data = useMemo(() => {
    return snapshots.map(s => {
      const point: Record<string, number | string> = {
        time: new Date(s.timestamp).toLocaleTimeString(),
        avg: s.cpu.average,
      };
      s.cpu.cores.forEach(c => { point[`core${c.id}`] = c.percent; });
      return point;
    });
  }, [snapshots]);

  const coreCount = snapshots[0]?.cpu.cores.length ?? 0;
  const latest = snapshots[snapshots.length - 1];

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle>CPU Usage</CardTitle>
          <span className={`text-sm font-semibold tabular-nums ${
            (latest?.cpu.average ?? 0) > 85 ? 'text-red-400' :
            (latest?.cpu.average ?? 0) > 70 ? 'text-yellow-400' : 'text-blue-400'
          }`}>{formatPercent(latest?.cpu.average ?? 0)}</span>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={160}>
          <LineChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#64748b' }} interval="preserveStartEnd" />
            <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={v => `${v}%`} />
            <Tooltip
              contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: 6, fontSize: 12 }}
              labelStyle={{ color: '#94a3b8' }}
              formatter={(v: number) => [`${v.toFixed(1)}%`]}
            />
            {coreCount <= 4 && Array.from({ length: coreCount }).map((_, i) => (
              <Line key={i} type="monotone" dataKey={`core${i}`} stroke={CHART_COLORS.cores[i % CHART_COLORS.cores.length]}
                dot={false} isAnimationActive={false} strokeWidth={1.5} name={`Core ${i}`} />
            ))}
            {coreCount > 4 && (
              <Line type="monotone" dataKey="avg" stroke={CHART_COLORS.cpu}
                dot={false} isAnimationActive={false} strokeWidth={2} name="Average" />
            )}
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
