import { useEffect, useState } from 'react';
import { Building2, Users, FolderTree, Plus } from 'lucide-react';
import api from '../services/api';

type Tab = 'companies' | 'departments' | 'users';

export default function Organizations() {
  const [activeTab, setActiveTab] = useState<Tab>('companies');
  const [companies, setCompanies] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [companyForm, setCompanyForm] = useState({ name: '', code: '' });
  const [deptForm, setDeptForm] = useState({ name: '', code: '', companyId: '' });
  const [userForm, setUserForm] = useState({ username: '', email: '', password: '', companyId: '', departmentId: '', roleIds: [] as string[] });

  const fetchAll = async () => {
    const [c, d, u, r] = await Promise.all([
      api.get('/companies'),
      api.get('/departments'),
      api.get('/users'),
      api.get('/roles')
    ]);
    setCompanies(c.data.data);
    setDepartments(d.data.data);
    setUsers(u.data.data);
    setRoles(r.data.data);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const submitCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await api.post('/companies', companyForm);
    setCompanyForm({ name: '', code: '' });
    await fetchAll();
    setLoading(false);
  };

  const submitDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptForm.companyId) return alert('请选择所属公司');
    setLoading(true);
    await api.post('/departments', deptForm);
    setDeptForm({ name: '', code: '', companyId: '' });
    await fetchAll();
    setLoading(false);
  };

  const submitUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await api.post('/users', userForm);
    setUserForm({ username: '', email: '', password: '', companyId: '', departmentId: '', roleIds: [] });
    await fetchAll();
    setLoading(false);
  };

  const tabs = [
    { key: 'companies', label: '公司', icon: Building2 },
    { key: 'departments', label: '部门', icon: FolderTree },
    { key: 'users', label: '成员', icon: Users }
  ];

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">组织架构</h1>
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

      {activeTab === 'companies' && (
        <div className="space-y-6">
          <div className="card">
            <h2 className="mb-4 text-sm font-semibold text-slate-700">新增公司</h2>
            <form onSubmit={submitCompany} className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <input className="input" placeholder="公司名称" value={companyForm.name} onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })} required />
              <input className="input" placeholder="公司代码" value={companyForm.code} onChange={(e) => setCompanyForm({ ...companyForm, code: e.target.value })} required />
              <button type="submit" className="btn-primary" disabled={loading}><Plus size={16} className="mr-1" /> 添加</button>
            </form>
          </div>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600"><tr><th className="px-4 py-3 text-left font-medium">名称</th><th className="px-4 py-3 text-left font-medium">代码</th><th className="px-4 py-3 text-left font-medium">状态</th></tr></thead>
              <tbody className="divide-y divide-border">
                {companies.map((c) => (
                  <tr key={c.id}><td className="px-4 py-3">{c.name}</td><td className="px-4 py-3">{c.code}</td><td className="px-4 py-3"><span className="badge-green">{c.status}</span></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'departments' && (
        <div className="space-y-6">
          <div className="card">
            <h2 className="mb-4 text-sm font-semibold text-slate-700">新增部门</h2>
            <form onSubmit={submitDept} className="grid grid-cols-1 gap-4 md:grid-cols-4">
              <input className="input" placeholder="部门名称" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} required />
              <input className="input" placeholder="部门代码" value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} required />
              <select className="input" value={deptForm.companyId} onChange={(e) => setDeptForm({ ...deptForm, companyId: e.target.value })} required>
                <option value="">选择公司</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <button type="submit" className="btn-primary" disabled={loading}><Plus size={16} className="mr-1" /> 添加</button>
            </form>
          </div>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600"><tr><th className="px-4 py-3 text-left font-medium">名称</th><th className="px-4 py-3 text-left font-medium">代码</th><th className="px-4 py-3 text-left font-medium">所属公司</th></tr></thead>
              <tbody className="divide-y divide-border">
                {departments.map((d) => (
                  <tr key={d.id}><td className="px-4 py-3">{d.name}</td><td className="px-4 py-3">{d.code}</td><td className="px-4 py-3">{companies.find((c) => c.id === d.company_id)?.name || '-'}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="space-y-6">
          <div className="card">
            <h2 className="mb-4 text-sm font-semibold text-slate-700">新增成员</h2>
            <form onSubmit={submitUser} className="grid grid-cols-1 gap-4 md:grid-cols-6">
              <input className="input" placeholder="用户名" value={userForm.username} onChange={(e) => setUserForm({ ...userForm, username: e.target.value })} required />
              <input className="input" placeholder="邮箱" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} />
              <input className="input" placeholder="初始密码" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} required />
              <select className="input" value={userForm.companyId} onChange={(e) => setUserForm({ ...userForm, companyId: e.target.value, departmentId: '' })}>
                <option value="">选择公司</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select className="input" value={userForm.departmentId} onChange={(e) => setUserForm({ ...userForm, departmentId: e.target.value })}>
                <option value="">选择部门</option>
                {departments.filter((d) => d.company_id === userForm.companyId).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <select className="input" value={userForm.roleIds[0] || ''} onChange={(e) => setUserForm({ ...userForm, roleIds: e.target.value ? [e.target.value] : [] })}>
                <option value="">选择角色</option>
                {roles.filter((r) => !r.is_system).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <div className="md:col-span-6"><button type="submit" className="btn-primary" disabled={loading}><Plus size={16} className="mr-1" /> 添加</button></div>
            </form>
          </div>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600"><tr><th className="px-4 py-3 text-left font-medium">用户名</th><th className="px-4 py-3 text-left font-medium">邮箱</th><th className="px-4 py-3 text-left font-medium">公司</th><th className="px-4 py-3 text-left font-medium">部门</th><th className="px-4 py-3 text-left font-medium">状态</th></tr></thead>
              <tbody className="divide-y divide-border">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">{u.username}</td>
                    <td className="px-4 py-3">{u.email || '-'}</td>
                    <td className="px-4 py-3">{u.company_name || '-'}</td>
                    <td className="px-4 py-3">{u.department_name || '-'}</td>
                    <td className="px-4 py-3"><span className="badge-green">{u.status}</span></td>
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
