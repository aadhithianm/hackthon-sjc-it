import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  Home, User, Menu, LogOut, Droplets, Shield, PlusCircle, HeartHandshake,
} from 'lucide-react';

const Sidebar = () => {
  const { user, signOut } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const roleNavItems = {
    donor: [
      { path: '/donor', icon: Home, label: t.nav.dashboard },
      { path: '/donor/requests', icon: HeartHandshake, label: t.nav.requests },
      { path: '/donor/profile', icon: User, label: t.nav.profile },
    ],
    requester: [
      { path: '/requester', icon: Home, label: t.nav.dashboard },
      { path: '/requester/create', icon: PlusCircle, label: t.nav.createRequest },
      { path: '/requester/profile', icon: User, label: t.nav.profile },
    ],
    coordinator: [
      { path: '/coordinator', icon: Shield, label: t.nav.coordinator },
      { path: '/coordinator/create', icon: PlusCircle, label: t.nav.createRequest },
      { path: '/coordinator/profile', icon: User, label: t.nav.profile },
    ],
  };

  const navItems = roleNavItems[user?.role] || [];

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <aside
      className={`hidden lg:flex flex-col bg-white border-r border-stone-200 h-screen sticky top-0 transition-all duration-200 ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      <div className="flex items-center gap-3 p-4 border-b border-stone-200">
        <div className="w-9 h-9 rounded-lg bg-red-700 flex items-center justify-center flex-shrink-0">
          <Droplets className="w-5 h-5 text-white" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <span className="font-bold text-base text-stone-900 block leading-tight">{t.brand}</span>
            <span className="text-[11px] text-stone-500">{t.roles[user?.role] || ''}</span>
          </div>
        )}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label="Toggle sidebar"
          className="ml-auto p-1.5 rounded-lg hover:bg-stone-100 text-stone-600"
        >
          <Menu className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Sidebar navigation">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-sm ${
                isActive
                  ? 'bg-red-50 text-red-800 font-semibold border border-red-200'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-red-700' : 'text-stone-500'}`} />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-stone-200">
        <div className={`flex items-center gap-3 p-2 rounded-lg ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-8 h-8 rounded-full bg-red-700 flex items-center justify-center flex-shrink-0 text-white text-xs font-bold">
            {user?.full_name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-stone-900 truncate">{user?.full_name}</p>
              <p className="text-xs text-stone-500 truncate">{user?.locality}</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            aria-label={t.signOut}
            title={t.signOut}
            className="p-1.5 rounded-lg hover:bg-red-50 text-stone-500 hover:text-red-700 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
