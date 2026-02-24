import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { DiskPartition } from '@/types/metrics.types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

interface Props { partitions: DiskPartition[] }

function diskColor(pct: number): string {
  if (pct >= 85) return '#ef4444';
  if (pct >= 70) return '#f59e0b';
  return '#10b981';
}

export function DiskChart({ partitions }: Props) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle>Disk Usage</CardTitle>
      </CardHeader>
      <CardContent>
        {partitions.length === 0 ? (
          <div className="h-[140px] flex items-center justify-center text-muted-foreground text-sm">No data</div>
        ) : (
          <div className="space-y-2">
            {partitions.map(p => (
              <div key={p.mount} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground font-mono">{p.mount}</span>
                  <span className={p.use_percent >= 85 ? 'text-red-400' : p.use_percent >= 70 ? 'text-yellow-400' : 'text-green-400'}>
                    {p.use_percent}% — {p.used_gb}GB / {p.size_gb}GB
                  </span>
                </div>
                <div className="w-full bg-secondary rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${p.use_percent}%`, backgroundColor: diskColor(p.use_percent) }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
