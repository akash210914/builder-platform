import { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { MetricsSnapshot } from '@/types/metrics.types';
import { CHART_COLORS } from '@/lib/constants';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { formatBytesPerSec } from '@/lib/formatters';

interface Props { snapshots: MetricsSnapshot[] }

export function NetworkChart({ snapshots }: Props) {
  const data = useMemo(() => snapshots.map(s => {
    const totRx = s.network.reduce((a, n) => a + n.rx_bytes_per_sec, 0);
    const totTx = s.network.reduce((a, n) => a + n.tx_bytes_per_sec, 0);
    return { time: new Date(s.timestamp).toLocaleTimeString(), rx: totRx, tx: totTx };
  }), [snapshots]);

  const latest = data[data.length - 1];

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle>Network I/O</CardTitle>
          {latest && (
            <div className="flex gap-3 text-xs tabular-nums">
              <span className="text-green-400">↓ {formatBytesPerSec(latest.rx)}</span>
              <span className="text-red-400">↑ {formatBytesPerSec(latest.tx)}</span>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={160}>
          <LineChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#64748b' }} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={v => formatBytesPerSec(v)} width={70} />
            <Tooltip
              contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: 6, fontSize: 12 }}
              formatter={(v: number, name: string) => [formatBytesPerSec(v), name === 'rx' ? '↓ Inbound' : '↑ Outbound']}
            />
            <Legend formatter={v => v === 'rx' ? '↓ Inbound' : '↑ Outbound'} wrapperStyle={{ fontSize: 11 }} />
            <Line type="monotone" dataKey="rx" stroke={CHART_COLORS.netRx} dot={false} isAnimationActive={false} strokeWidth={2} name="rx" />
            <Line type="monotone" dataKey="tx" stroke={CHART_COLORS.netTx} dot={false} isAnimationActive={false} strokeWidth={2} name="tx" />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
