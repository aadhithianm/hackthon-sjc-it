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
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#DDE3EC]"
    >
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center gap-0.5 min-w-20 min-h-11 py-1.5 rounded-[8px] text-[11px] ${
                isActive ? 'text-[#A3122D] font-semibold' : 'text-[#374151]'
              }`}
            >
              <Icon className="w-4 h-4" strokeWidth={1.75} />
              <span className="truncate max-w-24">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
