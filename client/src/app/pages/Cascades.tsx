import { useEffect, useState } from 'react';
import api from '../services/api';

interface Cascade {
  id: string;
  hub_id: string;
  hub_name: string;
  server_name: string;
  name: string;
  country_code: string;
  country_name: string;
  enabled: boolean;
  online: boolean;
  status: string;
}

export default function Cascades() {
  const [cascades, setCascades] = useState<Cascade[]>([]);
  const [loading, setLoading] = useState<string | null>(null);

  const fetchCascades = () => {
    api.get('/cascades').then((res) => setCascades(res.data.data));
  };

  useEffect(() => {
    fetchCascades();
    const interval = setInterval(fetchCascades, 5000);
    return () => clearInterval(interval);
  }, []);

  // 按 Hub 分组
  const grouped = cascades.reduce((acc, c) => {
    if (!acc[c.hub_id]) acc[c.hub_id] = [];
    acc[c.hub_id].push(c);
    return acc;
  }, {} as Record<string, Cascade[]>);

  const switchCountry = async (cascadeId: string) => {
    setLoading(cascadeId);
    try {
      await api.post('/cascades/switch', { cascadeId });
      fetchCascades();
    } catch (err: any) {
      alert(err.response?.data?.error || '切换失败');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">国家线路切换</h1>
      <div className="space-y-6">
        {Object.entries(grouped).map(([hubId, list]) => {
          const active = list.find((c) => c.enabled);
          return (
            <div key={hubId} className="card">
              <div className="mb-4 flex items-center justify-between border-b border-border pb-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">{list[0].hub_name}</h2>
                  <p className="text-sm text-slate-500">{list[0].server_name}</p>
                </div>
                <div className="text-right">
                  <div className="text-sm text-slate-500">当前国家</div>
                  <div className="text-lg font-bold text-primary">
                    {active ? `${active.country_name} (${active.country_code})` : '未启用'}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6">
                {list.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => switchCountry(c.id)}
                    disabled={loading === c.id || c.enabled}
                    className={`flex flex-col items-center justify-center rounded-xl border p-4 transition ${
                      c.enabled
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-border bg-white text-slate-700 hover:border-primary hover:bg-slate-50'
                    } disabled:opacity-60`}
                  >
                    <span className="text-2xl font-bold">{c.country_code}</span>
                    <span className="mt-1 text-sm">{c.country_name}</span>
                    {c.enabled && <span className="mt-2 text-xs font-medium">在线</span>}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
        {cascades.length === 0 && (
          <div className="p-8 text-center text-sm text-slate-500">暂无级联数据。</div>
        )}
      </div>
    </div>
  );
}
