import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

const BottomNav = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  const roleBottomNav = {
    donor: [
      { path: '/donor', label: t.nav.dashboard },
      { path: '/donor/requests', label: t.nav.requests },
      { path: '/donor/profile', label: t.nav.profile },
    ],
    requester: [
      { path: '/requester', label: t.nav.dashboard },
      { path: '/request', label: t.nav.createRequest },
      { path: '/requester/profile', label: t.nav.profile },
    ],
    coordinator: [
      { path: '/coordinator', label: t.nav.coordinator },
      { path: '/request', label: t.nav.createRequest },
      { path: '/coordinator/profile', label: t.nav.profile },
    ],
  };

  const navItems = (roleBottomNav[user?.role] || []).slice(0, 4);
  if (navItems.length === 0) return null;

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--surface)] border-t-2 border-[var(--rule-structural)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex items-stretch divide-x divide-[var(--rule)]">
        {navItems.map((item) => {
          const isActive =
            location.pathname === item.path ||
            (item.path === '/request' &&
              (location.pathname === '/requester/create' ||
                location.pathname === '/coordinator/create'));
          return (
            <Link
              key={item.path}
              to={item.path}
              aria-current={isActive ? 'page' : undefined}
              className={`flex-1 min-w-0 min-h-12 px-2 flex items-center justify-center text-xs text-center transition-colors duration-150 ${
                isActive
                  ? 'bg-[var(--ink)] text-[var(--surface)] font-semibold'
                  : 'text-[var(--ink-2)] hover:bg-[var(--bg)] hover:text-[var(--ink)]'
              }`}
            >
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
