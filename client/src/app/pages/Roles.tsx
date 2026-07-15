import { useEffect, useState } from 'react';
import { Shield, KeyRound, Plus, Trash2 } from 'lucide-react';
import api from '../services/api';

type Tab = 'roles' | 'acls';

const RESOURCE_TYPES = ['server', 'hub', 'cascade'];

export default function Roles() {
  const [activeTab, setActiveTab] = useState<Tab>('roles');
  const [roles, setRoles] = useState<any[]>([]);
  const [acls, setAcls] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [servers, setServers] = useState<any[]>([]);
  const [hubs, setHubs] = useState<any[]>([]);
  const [cascades, setCascades] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [roleForm, setRoleForm] = useState({ name: '', permissions: [] as string[] });
  const [aclForm, setAclForm] = useState({
    subjectType: 'role',
    subjectId: '',
    resourceType: 'cascade',
    resourceId: '*',
    permissions: [] as string[]
  });

  const fetchAll = async () => {
    const [r, a, p, u, s, h, c] = await Promise.all([
      api.get('/roles'),
      api.get('/acls/me'),
      api.get('/permissions'),
      api.get('/users'),
      api.get('/servers'),
      api.get('/hubs'),
      api.get('/cascades')
    ]);
    setRoles(r.data.data);
    setAcls(a.data.data);
    setPermissions(p.data.data);
    setUsers(u.data.data);
    setServers(s.data.data);
    setHubs(h.data.data);
    setCascades(c.data.data);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const submitRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await api.post('/roles', roleForm);
    setRoleForm({ name: '', permissions: [] });
    await fetchAll();
    setLoading(false);
  };

  const submitAcl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aclForm.subjectId || !aclForm.permissions.length) return;
    setLoading(true);
    await api.post('/acls', aclForm);
    setAclForm({ subjectType: 'role', subjectId: '', resourceType: 'cascade', resourceId: '*', permissions: [] });
    await fetchAll();
    setLoading(false);
  };

  const deleteAcl = async (id: string) => {
    if (!confirm('确认删除该授权？')) return;
    await api.delete(`/acls/${id}`);
    await fetchAll();
  };

  const resourceOptions = () => {
    if (aclForm.resourceType === 'server') return servers;
    if (aclForm.resourceType === 'hub') return hubs;
    if (aclForm.resourceType === 'cascade') return cascades;
    return [];
  };

  const tabs = [
    { key: 'roles', label: '角色', icon: Shield },
    { key: 'acls', label: '权限授权', icon: KeyRound }
  ];

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">角色与权限</h1>
      <div className="mb-6 flex gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key as Tab)}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              activeTab === t.key ? 'bg-primary text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <t.icon size={16} /> {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'roles' && (
        <div className="space-y-6">
          <div className="card">
            <h2 className="mb-4 text-sm font-semibold text-slate-700">新增角色</h2>
            <form onSubmit={submitRole}>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <input className="input" placeholder="角色名称" value={roleForm.name} onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })} required />
              </div>
              <div className="mt-4">
                <label className="mb-2 block text-sm font-medium text-slate-700">权限</label>
                <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                  {permissions.map((p) => (
                    <label key={p.code} className="flex items-center gap-2 rounded-lg border border-border p-2 text-sm hover:bg-slate-50">
                      <input
                        type="checkbox"
                        checked={roleForm.permissions.includes(p.code)}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...roleForm.permissions, p.code]
                            : roleForm.permissions.filter((c) => c !== p.code);
                          setRoleForm({ ...roleForm, permissions: next });
                        }}
                      />
                      <span className="text-slate-700">{p.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="mt-4">
                <button type="submit" className="btn-primary" disabled={loading}><Plus size={16} className="mr-1" /> 添加角色</button>
              </div>
            </form>
          </div>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600"><tr><th className="px-4 py-3 text-left font-medium">角色</th><th className="px-4 py-3 text-left font-medium">权限</th><th className="px-4 py-3 text-left font-medium">系统</th></tr></thead>
              <tbody className="divide-y divide-border">
                {roles.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3">{r.name}</td>
                    <td className="px-4 py-3">{r.permissions.map((p: string) => <span key={p} className="badge-gray mr-1">{p}</span>)}</td>
                    <td className="px-4 py-3">{r.is_system ? <span className="badge-green">是</span> : <span className="badge-gray">否</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'acls' && (
        <div className="space-y-6">
          <div className="card">
            <h2 className="mb-4 text-sm font-semibold text-slate-700">新增资源授权</h2>
            <form onSubmit={submitAcl}>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <select className="input" value={aclForm.subjectType} onChange={(e) => setAclForm({ ...aclForm, subjectType: e.target.value, subjectId: '' })}>
                  <option value="role">角色</option>
                  <option value="user">用户</option>
                </select>
                <select className="input" value={aclForm.subjectId} onChange={(e) => setAclForm({ ...aclForm, subjectId: e.target.value })} required>
                  <option value="">选择{aclForm.subjectType === 'role' ? '角色' : '用户'}</option>
                  {(aclForm.subjectType === 'role' ? roles : users).map((s) => (
                    <option key={s.id} value={s.id}>{s.name || s.username}</option>
                  ))}
                </select>
                <select className="input" value={aclForm.resourceType} onChange={(e) => setAclForm({ ...aclForm, resourceType: e.target.value, resourceId: '*' })}>
                  {RESOURCE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <select className="input" value={aclForm.resourceId} onChange={(e) => setAclForm({ ...aclForm, resourceId: e.target.value })}>
                  <option value="*">全部 {aclForm.resourceType}</option>
                  {resourceOptions().map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </div>
              <div className="mt-4">
                <label className="mb-2 block text-sm font-medium text-slate-700">授权权限</label>
                <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                  {permissions.filter((p) => p.resource_type === aclForm.resourceType || p.resource_type === 'all').map((p) => (
                    <label key={p.code} className="flex items-center gap-2 rounded-lg border border-border p-2 text-sm hover:bg-slate-50">
                      <input
                        type="checkbox"
                        checked={aclForm.permissions.includes(p.code)}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...aclForm.permissions, p.code]
                            : aclForm.permissions.filter((c) => c !== p.code);
                          setAclForm({ ...aclForm, permissions: next });
                        }}
                      />
                      <span className="text-slate-700">{p.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="mt-4">
                <button type="submit" className="btn-primary" disabled={loading}><Plus size={16} className="mr-1" /> 添加授权</button>
              </div>
            </form>
          </div>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600"><tr><th className="px-4 py-3 text-left font-medium">主体</th><th className="px-4 py-3 text-left font-medium">资源</th><th className="px-4 py-3 text-left font-medium">权限</th><th className="px-4 py-3 text-left font-medium">操作</th></tr></thead>
              <tbody className="divide-y divide-border">
                {acls.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3">{a.subject_type}: {a.subject_id}</td>
                    <td className="px-4 py-3">{a.resource_type}: {a.resource_id}</td>
                    <td className="px-4 py-3">{a.permissions.map((p: string) => <span key={p} className="badge-gray mr-1">{p}</span>)}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => deleteAcl(a.id)} className="text-red-600 hover:text-red-700"><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
