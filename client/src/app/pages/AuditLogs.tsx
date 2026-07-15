import { useEffect, useState } from 'react';
import { Download, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../services/api';

interface AuditLog {
  id: string;
  user_id: string;
  username?: string;
  action: string;
  resource_type: string;
  resource_id: string;
  status: 'success' | 'failure';
  detail: any;
  created_at: number;
}

const ACTION_OPTIONS = [
  { value: '', label: '全部操作' },
  { value: 'login', label: '登录' },
  { value: 'logout', label: '退出' },
  { value: 'cascade_switch', label: '级联切换' },
  { value: 'cascade_create', label: '创建级联' },
  { value: 'user_create', label: '创建用户' },
  { value: 'server_create', label: '创建服务端' },
  { value: 'hub_create', label: '创建 Hub' }
];

export default function AuditLogs() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [filters, setFilters] = useState({ action: '', userId: '' });
  const [pagination, setPagination] = useState({ page: 1, pageSize: 15, total: 0 });
  const [loading, setLoading] = useState(false);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/audit', {
        params: {
          page: pagination.page,
          pageSize: pagination.pageSize,
          action: filters.action || undefined,
          userId: filters.userId || undefined
        }
      });
      const userMap = new Map(users.map((u) => [u.id, u.username]));
      setLogs(res.data.data.map((l: AuditLog) => ({ ...l, username: userMap.get(l.user_id) || l.user_id || '系统' })));
      setPagination((p) => ({ ...p, total: res.data.total }));
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    const res = await api.get('/users');
    setUsers(res.data.data);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [pagination.page, filters, users]);

  const exportCsv = () => {
    const headers = ['时间', '用户', '操作', '资源类型', '资源ID', '状态', '详情'];
    const rows = logs.map((l) => [
      new Date(l.created_at * 1000).toLocaleString(),
      l.username,
      l.action,
      l.resource_type || '-',
      l.resource_id || '-',
      l.status,
      l.detail ? JSON.stringify(l.detail) : ''
    ]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalPages = Math.ceil(pagination.total / pagination.pageSize) || 1;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">审计日志</h1>
      <div className="card mb-6">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">操作类型</label>
            <select
              className="input min-w-[160px]"
              value={filters.action}
              onChange={(e) => setFilters({ ...filters, action: e.target.value })}
            >
              {ACTION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">用户</label>
            <select
              className="input min-w-[160px]"
              value={filters.userId}
              onChange={(e) => setFilters({ ...filters, userId: e.target.value })}
            >
              <option value="">全部用户</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.username}</option>
              ))}
            </select>
          </div>
          <div className="flex-1" />
          <button onClick={exportCsv} className="btn-secondary" disabled={loading}>
            <Download size={16} className="mr-2" /> 导出 CSV
          </button>
        </div>
      </div>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 text-left font-medium">时间</th>
              <th className="px-4 py-3 text-left font-medium">用户</th>
              <th className="px-4 py-3 text-left font-medium">操作</th>
              <th className="px-4 py-3 text-left font-medium">资源</th>
              <th className="px-4 py-3 text-left font-medium">状态</th>
              <th className="px-4 py-3 text-left font-medium">详情</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3 whitespace-nowrap">{new Date(l.created_at * 1000).toLocaleString()}</td>
                <td className="px-4 py-3">{l.username}</td>
                <td className="px-4 py-3">{l.action}</td>
                <td className="px-4 py-3">{l.resource_type || '-'}/{l.resource_id || '-'}</td>
                <td className="px-4 py-3">
                  {l.status === 'success' ? <span className="badge-green">成功</span> : <span className="badge-red">失败</span>}
                </td>
                <td className="px-4 py-3 max-w-xs truncate" title={l.detail ? JSON.stringify(l.detail) : ''}>
                  {l.detail ? JSON.stringify(l.detail) : '-'}
                </td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">暂无日志</td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="flex items-center justify-between border-t border-border px-4 py-3">
          <div className="text-sm text-slate-500">
            共 {pagination.total} 条，第 {pagination.page}/{totalPages} 页
          </div>
          <div className="flex gap-2">
            <button
              className="btn-secondary px-3 py-1.5"
              disabled={pagination.page <= 1 || loading}
              onClick={() => setPagination({ ...pagination, page: pagination.page - 1 })}
            >
              <ChevronLeft size={16} /> 上一页
            </button>
            <button
              className="btn-secondary px-3 py-1.5"
              disabled={pagination.page >= totalPages || loading}
              onClick={() => setPagination({ ...pagination, page: pagination.page + 1 })}
            >
              下一页 <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
