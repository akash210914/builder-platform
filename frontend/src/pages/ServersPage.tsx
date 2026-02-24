import { useState, useEffect } from 'react';
import { Plus, CheckCircle, XCircle, Loader2, Trash2 } from 'lucide-react';
import { serversApi } from '@/api/servers.api';
import { ServerRecord } from '@/types/api.types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

export function ServersPage() {
  const [servers, setServers] = useState<ServerRecord[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [testing, setTesting] = useState<number | null>(null);
  const [testResult, setTestResult] = useState<Record<number, { success: boolean; latency_ms: number }>>({});

  useEffect(() => {
    serversApi.list().then(setServers).catch(() => {});
  }, []);

  const handleTestConnection = async (id: number) => {
    setTesting(id);
    try {
      const result = await serversApi.testConnection(id);
      setTestResult(prev => ({ ...prev, [id]: result }));
    } finally {
      setTesting(null);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this server?')) return;
    await serversApi.delete(id);
    setServers(prev => prev.filter(s => s.id !== id));
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Servers</h1>
          <p className="text-sm text-muted-foreground">Manage NOVUS server SSH connections</p>
        </div>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus className="w-4 h-4" /> Add Server
        </Button>
      </div>

      {showForm && <AddServerForm onCreated={s => { setServers(prev => [...prev, s]); setShowForm(false); }} />}

      <div className="space-y-3">
        {servers.length === 0 && (
          <div className="text-center py-12 text-muted-foreground text-sm border border-dashed border-border rounded-lg">
            No servers configured yet. Add your NOVUS server to get started.
          </div>
        )}
        {servers.map(s => (
          <div key={s.id} className="rounded-lg border border-border bg-card p-4 flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-medium text-sm">{s.name}</p>
                <Badge variant={s.environment === 'production' ? 'error' : s.environment === 'staging' ? 'warning' : 'secondary'}>
                  {s.environment}
                </Badge>
                {!s.is_active && <Badge variant="secondary">Inactive</Badge>}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 font-mono">{s.host}:{s.port}</p>
              {s.description && <p className="text-xs text-muted-foreground">{s.description}</p>}
            </div>

            {testResult[s.id] && (
              <div className="flex items-center gap-1.5 text-xs">
                {testResult[s.id].success
                  ? <><CheckCircle className="w-4 h-4 text-green-400" /><span className="text-green-400">{testResult[s.id].latency_ms}ms</span></>
                  : <><XCircle className="w-4 h-4 text-red-400" /><span className="text-red-400">Failed</span></>
                }
              </div>
            )}

            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => handleTestConnection(s.id)} disabled={testing === s.id}>
                {testing === s.id ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Test'}
              </Button>
              <Button variant="ghost" size="icon" onClick={() => handleDelete(s.id)} className="h-8 w-8 text-muted-foreground hover:text-red-400">
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AddServerForm({ onCreated }: { onCreated: (s: ServerRecord) => void }) {
  const [form, setForm] = useState({
    name: '', host: '', port: '22', environment: 'production',
    sshUsername: 'root', authType: 'key', privateKey: '', password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const server = await serversApi.create({
        name: form.name, host: form.host, port: parseInt(form.port),
        environment: form.environment,
        ssh: {
          username: form.sshUsername, auth_type: form.authType,
          private_key: form.authType === 'key' ? form.privateKey : undefined,
          password: form.authType === 'password' ? form.password : undefined,
        },
      });
      onCreated(server);
    } catch {
      setError('Failed to create server');
    } finally {
      setLoading(false);
    }
  };

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border border-border bg-card p-5 space-y-4">
      <h3 className="text-sm font-semibold">Add New Server</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium">Name</label>
          <Input value={form.name} onChange={e => set('name', e.target.value)} placeholder="NOVUS Production" required />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium">Host / IP</label>
          <Input value={form.host} onChange={e => set('host', e.target.value)} placeholder="217.217.249.100" required />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium">SSH Port</label>
          <Input value={form.port} onChange={e => set('port', e.target.value)} type="number" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium">Environment</label>
          <select value={form.environment} onChange={e => set('environment', e.target.value)} className="h-9 w-full text-sm rounded-md border border-input bg-background px-3 text-foreground">
            <option value="production">Production</option>
            <option value="staging">Staging</option>
            <option value="dev">Development</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium">SSH Username</label>
          <Input value={form.sshUsername} onChange={e => set('sshUsername', e.target.value)} placeholder="root" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium">Auth Type</label>
          <select value={form.authType} onChange={e => set('authType', e.target.value)} className="h-9 w-full text-sm rounded-md border border-input bg-background px-3 text-foreground">
            <option value="key">SSH Key</option>
            <option value="password">Password</option>
          </select>
        </div>
      </div>
      {form.authType === 'key' ? (
        <div className="space-y-1.5">
          <label className="text-xs font-medium">Private Key (PEM)</label>
          <textarea
            value={form.privateKey} onChange={e => set('privateKey', e.target.value)}
            placeholder="-----BEGIN OPENSSH PRIVATE KEY-----&#10;..."
            className="w-full h-28 text-xs font-mono rounded-md border border-input bg-transparent px-3 py-2 resize-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            required
          />
        </div>
      ) : (
        <div className="space-y-1.5">
          <label className="text-xs font-medium">SSH Password</label>
          <Input type="password" value={form.password} onChange={e => set('password', e.target.value)} required />
        </div>
      )}
      {error && <p className="text-sm text-red-400">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={loading}>
          {loading && <Loader2 className="w-3 h-3 animate-spin" />} Add Server
        </Button>
      </div>
    </form>
  );
}
