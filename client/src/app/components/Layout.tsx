import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Server, Network, GitMerge, Building2, ShieldCheck, FileText, LogOut } from 'lucide-react';
import api, { clearAuth } from '../services/api';

export default function Layout() {
  const [user, setUser] = useState<any>(null);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/auth/me')
      .then((res) => setUser(res.data))
      .catch(() => {
        clearAuth();
        navigate('/login');
      });
  }, []);

  const logout = () => {
    clearAuth();
    navigate('/login');
  };

  const navItems = [
    { to: '/', icon: LayoutDashboard, label: '仪表盘' },
    { to: '/servers', icon: Server, label: '服务端' },
    { to: '/hubs', icon: Network, label: 'Hub' },
    { to: '/cascades', icon: GitMerge, label: '级联' },
    { to: '/organizations', icon: Building2, label: '组织架构' },
    { to: '/roles', icon: ShieldCheck, label: '角色权限' },
    { to: '/audit', icon: FileText, label: '审计日志' }
  ];

  return (
    <div className="flex h-screen">
      <aside className="w-64 border-r border-border bg-white">
        <div className="flex h-16 items-center border-b border-border px-6">
          <span className="text-lg font-bold text-primary">SoftEther Tenant</span>
        </div>
        <nav className="p-4">
          <ul className="space-y-2">
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                      isActive ? 'bg-primary/10 text-primary' : 'text-slate-600 hover:bg-slate-50'
                    }`
                  }
                >
                  <item.icon size={18} />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <div className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-border bg-white px-8">
          <div className="text-sm text-slate-500">
            {user ? `当前租户：${user.tenantName}` : '加载中...'}
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-700">{user?.username}</span>
            <button onClick={logout} className="btn-secondary">
              <LogOut size={16} className="mr-1" /> 退出
            </button>
          </div>
        </header>
        <main className="flex-1 overflow-auto p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
