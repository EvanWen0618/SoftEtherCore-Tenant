import { useEffect, useState } from 'react';
import api from '../services/api';

export default function Dashboard() {
  const [stats, setStats] = useState({ servers: 0, hubs: 0, cascades: 0, online: 0 });

  useEffect(() => {
    Promise.all([
      api.get('/servers'),
      api.get('/hubs'),
      api.get('/cascades')
    ]).then(([servers, hubs, cascades]) => {
      setStats({
        servers: servers.data.data.length,
        hubs: hubs.data.data.length,
        cascades: cascades.data.data.length,
        online: cascades.data.data.filter((c: any) => c.online).length
      });
    });
  }, []);

  const cards = [
    { label: '服务端', value: stats.servers, color: 'bg-blue-50 text-blue-700' },
    { label: 'Hub', value: stats.hubs, color: 'bg-purple-50 text-purple-700' },
    { label: '级联连接', value: stats.cascades, color: 'bg-amber-50 text-amber-700' },
    { label: '在线级联', value: stats.online, color: 'bg-green-50 text-green-700' }
  ];

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">仪表盘</h1>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="card">
            <div className="text-sm text-slate-500">{card.label}</div>
            <div className={`mt-2 text-3xl font-bold ${card.color.split(' ')[1]}`}>{card.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
