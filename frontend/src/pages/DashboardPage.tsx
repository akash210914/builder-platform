import { Activity, Server, AlertCircle } from 'lucide-react';

export function DashboardPage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-lg font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Welcome to Builder Platform</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <a href="/monitoring" className="rounded-lg border border-border bg-card p-5 hover:border-blue-700/50 hover:bg-blue-950/10 transition-colors block">
          <Activity className="w-6 h-6 text-blue-400 mb-3" />
          <h3 className="font-medium text-sm">Monitoring</h3>
          <p className="text-xs text-muted-foreground mt-1">Real-time metrics, logs, and container health</p>
        </a>
        <a href="/servers" className="rounded-lg border border-border bg-card p-5 hover:border-blue-700/50 hover:bg-blue-950/10 transition-colors block">
          <Server className="w-6 h-6 text-purple-400 mb-3" />
          <h3 className="font-medium text-sm">Servers</h3>
          <p className="text-xs text-muted-foreground mt-1">Manage NOVUS server connections</p>
        </a>
        <div className="rounded-lg border border-border bg-card p-5 opacity-50">
          <AlertCircle className="w-6 h-6 text-yellow-400 mb-3" />
          <h3 className="font-medium text-sm">More coming soon</h3>
          <p className="text-xs text-muted-foreground mt-1">Deployments, load testing, alerts...</p>
        </div>
      </div>
    </div>
  );
}
