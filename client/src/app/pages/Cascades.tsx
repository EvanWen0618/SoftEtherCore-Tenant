import { useEffect, useState } from 'react';
import api from '../services/api';

export default function Cascades() {
  const [cascades, setCascades] = useState<any[]>([]);
  const [loading, setLoading] = useState<string | null>(null);

  const fetchCascades = () => {
    api.get('/cascades').then((res) => setCascades(res.data.data));
  };

  useEffect(() => {
    fetchCascades();
  }, []);

  const toggle = async (c: any, action: 'enable' | 'disable') => {
    setLoading(c.id);
    try {
      await api.post('/cascades/toggle', {
        serverId: c.server_id,
        hubId: c.hub_id,
        cascadeId: c.id,
        action
      });
      fetchCascades();
    } catch (err: any) {
      alert(err.response?.data?.error || '操作失败');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">级联管理</h1>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 text-left">服务端</th>
              <th className="px-4 py-3 text-left">Hub</th>
              <th className="px-4 py-3 text-left">级联名称</th>
              <th className="px-4 py-3 text-left">状态</th>
              <th className="px-4 py-3 text-left">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {cascades.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3">{c.server_name}</td>
                <td className="px-4 py-3">{c.hub_name}</td>
                <td className="px-4 py-3">{c.name}</td>
                <td className="px-4 py-3">
                  <span className={c.enabled ? 'badge-green' : 'badge-gray'}>
                    {c.enabled ? '已启用' : '已停用'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {c.enabled ? (
                    <button
                      className="btn-secondary text-red-600 hover:bg-red-50"
                      onClick={() => toggle(c, 'disable')}
                      disabled={loading === c.id}
                    >
                      {loading === c.id ? '处理中...' : '停用'}
                    </button>
                  ) : (
                    <button
                      className="btn-primary bg-green-600 hover:bg-green-700"
                      onClick={() => toggle(c, 'enable')}
                      disabled={loading === c.id}
                    >
                      {loading === c.id ? '处理中...' : '启用'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {cascades.length === 0 && (
          <div className="p-8 text-center text-sm text-slate-500">暂无级联数据，请先在 Hub 中创建级联配置。</div>
        )}
      </div>
    </div>
  );
}
