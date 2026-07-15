import { useEffect, useState } from 'react';
import api from '../services/api';

export default function Hubs() {
  const [hubs, setHubs] = useState<any[]>([]);
  const [servers, setServers] = useState<any[]>([]);
  const [form, setForm] = useState({ serverId: '', name: '' });
  const [loading, setLoading] = useState(false);

  const fetchData = () => {
    api.get('/servers').then((res) => setServers(res.data.data));
    api.get('/hubs').then((res) => setHubs(res.data.data));
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/hubs', form);
      setForm({ serverId: '', name: '' });
      fetchData();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Hub 管理</h1>
      <div className="card mb-6">
        <h2 className="mb-4 text-sm font-semibold text-slate-700">新增 Hub</h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 md:flex-row">
          <select className="input" value={form.serverId} onChange={(e) => setForm({ ...form, serverId: e.target.value })} required>
            <option value="">选择服务端</option>
            {servers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <input className="input" placeholder="Hub 名称" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <button type="submit" className="btn-primary" disabled={loading}>添加</button>
        </form>
      </div>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr><th className="px-4 py-3 text-left">服务端</th><th className="px-4 py-3 text-left">Hub</th><th className="px-4 py-3 text-left">状态</th></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {hubs.map((h) => (
              <tr key={h.id}>
                <td className="px-4 py-3">{h.server_name}</td>
                <td className="px-4 py-3">{h.name}</td>
                <td className="px-4 py-3"><span className={h.online ? 'badge-green' : 'badge-gray'}>{h.online ? '在线' : '离线'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
