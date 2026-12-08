import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useLanguage } from '../../context/LanguageContext';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Segmented } from '../ui/Segmented';
import { Bell, LogOut, X } from 'lucide-react';
import { formatDistanceToNow } from '../../utils/dateUtils';
import { ROLE_HOME } from '../../utils/roleHome';

const Header = ({ publicMode = false }) => {
  const { user, isAuthenticated, signOut } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const { lang, setLang, t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowNotifications(false);
    };
    const onClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const roleNavItems = {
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

  const navItems =
    !publicMode && isAuthenticated && user?.role
      ? roleNavItems[user.role] || []
      : [
          { path: '/', label: t.nav.board },
          { path: '/request', label: t.nav.createRequest },
          { path: '/login', label: t.signIn },
        ];

  const homeLink = isAuthenticated && user?.role ? ROLE_HOME[user.role] || '/' : '/';

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 bg-[var(--surface)] border-b-2 border-[var(--rule-structural)]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        {/* Left: Wordmark + center-left route links */}
        <div className="flex items-center gap-6 min-w-0">
          <Link
            to={homeLink}
            className="inline-flex items-center gap-2 font-display font-bold text-lg tracking-[-0.02em] text-[var(--ink)] shrink-0"
          >
            <span
              aria-hidden="true"
              className="inline-block w-2.5 h-2.5 bg-[var(--signal)] rounded-[1px]"
            />
            <span>{t.brand}</span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-5 min-w-0"
          >
            {navItems.map((item) => {
              const active =
                location.pathname === item.path ||
                (item.path === '/request' &&
                  (location.pathname === '/requester/create' ||
                    location.pathname === '/coordinator/create'));
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  className={`h-14 inline-flex items-center text-sm whitespace-nowrap border-b-2 -mb-[2px] transition-colors duration-150 ${
                    active
                      ? 'border-[var(--ink)] text-[var(--ink)] font-semibold'
                      : 'border-transparent text-[var(--ink-2)] hover:text-[var(--ink)]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: EN | தமிழ் segmented toggle + Theme + Notifications + Sign out */}
        <div className="flex items-center gap-2 shrink-0">
          <Segmented
            ariaLabel="Language"
            value={lang}
            onChange={setLang}
            options={[
              { value: 'en', label: 'EN' },
              { value: 'ta', label: 'தமிழ்' },
            ]}
          />

          <ThemeToggle compact />

          {isAuthenticated && !publicMode && (
            <>
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setShowNotifications((s) => !s)}
                  aria-label={t.nav.notifications}
                  aria-expanded={showNotifications}
                  className="h-8 w-8 inline-flex items-center justify-center rounded-[2px] border border-[var(--ink)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--bg)] relative transition-colors duration-150 cursor-pointer"
                >
                  <Bell className="w-4 h-4" strokeWidth={1.75} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 bg-[var(--signal)] text-[var(--signal-fg)] text-[10px] font-semibold font-mono-tabular rounded-[2px] flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] bg-[var(--surface)] rounded-[2px] border-2 border-[var(--rule-structural)] overflow-hidden z-50">
                    <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[var(--rule)] bg-[var(--bg)]">
                      <h2 className="font-semibold text-xs uppercase tracking-normal text-[var(--ink)]">
                        {t.nav.notifications}
                      </h2>
                      <div className="flex items-center gap-2">
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={markAllAsRead}
                            className="text-xs font-medium text-[var(--signal)] hover:underline cursor-pointer"
                          >
                            {t.actions.markAllRead}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setShowNotifications(false)}
                          aria-label={t.actions.close}
                          className="p-1 rounded-[2px] hover:bg-[var(--surface)] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5 text-[var(--ink)]" strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-[var(--rule)]">
                      {notifications.length === 0 ? (
                        <div className="p-5 text-center text-xs text-[var(--ink-3)]">
                          {t.common.noNotifications}
                        </div>
                      ) : (
                        notifications.slice(0, 12).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => markAsRead(n.id)}
                            className={`w-full text-left p-3 hover:bg-[var(--bg)] transition-colors cursor-pointer ${
                              !n.is_read ? 'border-l-2 border-l-[var(--signal)]' : ''
                            }`}
                          >
                            <p className="text-xs font-semibold text-[var(--ink)]">{n.title}</p>
                            <p className="text-xs text-[var(--ink-2)] mt-0.5">{n.message}</p>
                            <p className="text-[11px] font-mono-tabular text-[var(--ink-3)] mt-1">
                              {formatDistanceToNow(n.created_at, lang)}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleLogout}
                aria-label={t.signOut}
                title={t.signOut}
                className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--rule)] bg-[var(--surface)] text-xs font-medium text-[var(--ink-2)] hover:border-[var(--ink)] hover:text-[var(--ink)] transition-colors duration-150 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">{t.signOut}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
