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
      className={`hidden lg:flex flex-col bg-white dark:bg-[#131922] border-r border-[#DDE3EC] dark:border-[#252F3F] h-screen sticky top-0 transition-[width] duration-200 ${
        collapsed ? 'w-[72px]' : 'w-64'
      }`}
    >
      <div className="flex items-center gap-3 p-4 border-b border-[#DDE3EC] dark:border-[#252F3F] h-16">
        <div className="w-8 h-8 rounded-[8px] bg-[#A3122D] dark:bg-[#BE123C] flex items-center justify-center flex-shrink-0">
          <Droplets className="w-4 h-4 text-white" strokeWidth={1.75} />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <span className="font-display font-semibold text-base text-[#111827] dark:text-[#F3F4F6] block leading-tight">
              {t.brand}
            </span>
            <span className="text-[11px] text-[#4B5563] dark:text-[#94A3B8]">
              {t.roles[user?.role] || ''}
            </span>
          </div>
        )}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label="Toggle sidebar"
          className="ml-auto p-1.5 rounded-[6px] hover:bg-[#EAEEF4] dark:hover:bg-[#1A222E] text-[#374151] dark:text-[#CBD5E1] cursor-pointer"
        >
          <Menu className="w-4 h-4" strokeWidth={1.75} />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Primary navigation">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              title={collapsed ? item.label : undefined}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-2.5 h-9 px-3 rounded-[8px] text-sm transition-colors ${
                collapsed ? 'justify-center px-0' : ''
              } ${
                isActive
                  ? 'bg-[#FDF2F4] text-[#860D23] font-medium border border-[#F2C0CA] dark:bg-[#2B121B] dark:text-[#FDA4AF] dark:border-[#6E1D34]'
                  : 'text-[#374151] hover:bg-[#F4F6F9] hover:text-[#111827] dark:text-[#CBD5E1] dark:hover:bg-[#1A222E] dark:hover:text-[#F3F4F6]'
              }`}
            >
              <Icon
                className={`w-4 h-4 flex-shrink-0 ${
                  isActive
                    ? 'text-[#A3122D] dark:text-[#FDA4AF]'
                    : 'text-[#4B5563] dark:text-[#94A3B8]'
                }`}
                strokeWidth={1.75}
              />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#DDE3EC] dark:border-[#252F3F]">
        <div className={`flex items-center gap-2.5 p-2 rounded-[8px] ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-8 h-8 rounded-full bg-[#EAEEF4] border border-[#C2CBD9] dark:bg-[#1A222E] dark:border-[#364459] flex items-center justify-center flex-shrink-0 text-[#111827] dark:text-[#F3F4F6] text-xs font-medium">
            {user?.full_name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6] truncate">
                {user?.full_name}
              </p>
              <p className="text-xs text-[#4B5563] dark:text-[#94A3B8] truncate">{user?.locality}</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            aria-label={t.signOut}
            title={t.signOut}
            className="p-1.5 rounded-[6px] hover:bg-[#FDF2F4] text-[#374151] hover:text-[#A3122D] dark:text-[#CBD5E1] dark:hover:bg-[#2B121B] dark:hover:text-[#FDA4AF] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
