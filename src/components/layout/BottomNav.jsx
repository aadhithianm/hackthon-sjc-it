import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Home, HeartHandshake, User, PlusCircle, Shield } from 'lucide-react';

const BottomNav = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  const roleBottomNav = {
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

  const navItems = roleBottomNav[user?.role] || [];

  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-[#131922] border-t border-[#DDE3EC] dark:border-[#252F3F] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex items-stretch justify-around h-16 px-2 gap-1">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              aria-current={isActive ? 'page' : undefined}
              className={`flex-1 flex flex-col items-center justify-center gap-1 min-w-0 min-h-11 py-1.5 px-1 rounded-[8px] text-[11px] transition-colors ${
                isActive
                  ? 'text-[#A3122D] dark:text-[#FDA4AF] font-semibold bg-[#FDF2F4]/70 dark:bg-[#2B121B]/70'
                  : 'text-[#374151] dark:text-[#CBD5E1]'
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" strokeWidth={1.75} />
              <span className="truncate max-w-full">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
