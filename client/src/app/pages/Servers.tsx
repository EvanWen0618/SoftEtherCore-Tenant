import { useEffect, useState } from 'react';
import api from '../services/api';

export default function Servers() {
  const [servers, setServers] = useState<any[]>([]);
  const [form, setForm] = useState({ name: '', host: '', port: '443', agentUrl: '' });
  const [loading, setLoading] = useState(false);

  const fetchServers = () => {
    api.get('/servers').then((res) => setServers(res.data.data));
  };

  useEffect(() => {
    fetchServers();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/servers', {
        name: form.name,
        host: form.host,
        port: parseInt(form.port),
        agentUrl: form.agentUrl
      });
      setForm({ name: '', host: '', port: '443', agentUrl: '' });
      fetchServers();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">服务端管理</h1>
      <div className="card mb-6">
        <h2 className="mb-4 text-sm font-semibold text-slate-700">新增服务端</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <input className="input" placeholder="名称" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="input" placeholder="主机地址" value={form.host} onChange={(e) => setForm({ ...form, host: e.target.value })} required />
          <input className="input" placeholder="端口" value={form.port} onChange={(e) => setForm({ ...form, port: e.target.value })} required />
          <input className="input" placeholder="Agent URL" value={form.agentUrl} onChange={(e) => setForm({ ...form, agentUrl: e.target.value })} required />
          <div className="md:col-span-4">
            <button type="submit" className="btn-primary" disabled={loading}>添加</button>
          </div>
        </form>
      </div>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 text-left font-medium">名称</th>
              <th className="px-4 py-3 text-left font-medium">主机</th>
              <th className="px-4 py-3 text-left font-medium">Agent URL</th>
              <th className="px-4 py-3 text-left font-medium">状态</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {servers.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3">{s.name}</td>
                <td className="px-4 py-3">{s.host}:{s.port}</td>
                <td className="px-4 py-3">{s.agent_url}</td>
                <td className="px-4 py-3"><span className="badge-gray">{s.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
