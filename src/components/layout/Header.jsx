import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useLanguage } from '../../context/LanguageContext';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Bell, X, Languages, Droplets, LogOut, User } from 'lucide-react';
import { formatDistanceToNow } from '../../utils/dateUtils';
import { ROLE_HOME } from '../../utils/roleHome';

const Header = () => {
  const { user, signOut } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const { lang, toggleLang, t } = useLanguage();
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowNotifications(false);
        setShowUserMenu(false);
      }
    };
    const onClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const profilePath = `${ROLE_HOME[user?.role] || '/donor'}/profile`;

  const handleLogout = async () => {
    setShowUserMenu(false);
    await signOut();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 bg-[#F4F6F9]/95 dark:bg-[#0C1016]/95 backdrop-blur-sm border-b border-[#DDE3EC] dark:border-[#252F3F]">
      <div className="flex items-center justify-between px-4 lg:px-8 h-16 gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="lg:hidden w-8 h-8 rounded-[8px] bg-[#A3122D] dark:bg-[#BE123C] flex items-center justify-center flex-shrink-0">
            <Droplets className="w-4 h-4 text-white" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <span className="lg:hidden font-display font-semibold text-base text-[#111827] dark:text-[#F3F4F6] truncate block">
              {t.brand}
            </span>
            <p className="hidden lg:block text-xs font-medium text-[#374151] dark:text-[#CBD5E1]">
              {t.cityTag}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle compact />

          <button
            type="button"
            onClick={toggleLang}
            aria-label="Switch language"
            className="inline-flex items-center gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 rounded-[8px] border border-[#C2CBD9] bg-white text-xs font-medium text-[#111827] hover:bg-[#EAEEF4] dark:border-[#364459] dark:bg-[#131922] dark:text-[#F3F4F6] dark:hover:bg-[#1A222E] transition-colors cursor-pointer"
          >
            <Languages className="w-3.5 h-3.5 text-[#374151] dark:text-[#CBD5E1]" strokeWidth={1.75} />
            <span>{t.languageLabel}</span>
          </button>

          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setShowUserMenu(false);
                setShowNotifications((s) => !s);
              }}
              aria-label={t.nav.notifications}
              aria-expanded={showNotifications}
              className="h-8 w-8 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-[8px] border border-[#DDE3EC] bg-white text-[#374151] hover:bg-[#EAEEF4] dark:border-[#364459] dark:bg-[#131922] dark:text-[#CBD5E1] dark:hover:bg-[#1A222E] relative transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" strokeWidth={1.75} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-[#A3122D] dark:bg-[#E11D48] text-white text-[10px] font-medium font-mono-tabular rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white dark:bg-[#131922] rounded-[12px] shadow-[0_12px_32px_rgba(24,20,18,0.12)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.45)] border border-[#DDE3EC] dark:border-[#364459] overflow-hidden z-50">
                <div className="flex items-center justify-between px-4 py-3 border-b border-[#DDE3EC] dark:border-[#252F3F]">
                  <h2 className="font-medium text-sm text-[#111827] dark:text-[#F3F4F6]">
                    {t.nav.notifications}
                  </h2>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllAsRead}
                        className="text-xs font-medium text-[#A3122D] dark:text-[#FDA4AF] hover:underline cursor-pointer"
                      >
                        {t.actions.markAllRead}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowNotifications(false)}
                      aria-label={t.actions.close}
                      className="p-1 rounded-[6px] hover:bg-[#EAEEF4] dark:hover:bg-[#1A222E] cursor-pointer"
                    >
                      <X className="w-4 h-4 text-[#374151] dark:text-[#CBD5E1]" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-[#DDE3EC] dark:divide-[#252F3F]">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-sm text-[#4B5563] dark:text-[#94A3B8]">
                      {t.common.noNotifications}
                    </div>
                  ) : (
                    notifications.slice(0, 12).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => markAsRead(n.id)}
                        className={`w-full text-left p-3.5 hover:bg-[#F4F6F9] dark:hover:bg-[#1A222E] transition-colors cursor-pointer ${
                          !n.is_read ? 'bg-[#FDF2F4] dark:bg-[#2B121B]/60' : ''
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                              n.is_read
                                ? 'bg-[#C2CBD9] dark:bg-[#364459]'
                                : 'bg-[#A3122D] dark:bg-[#FB7185]'
                            }`}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6]">
                              {n.title}
                            </p>
                            <p className="text-xs text-[#374151] dark:text-[#CBD5E1] mt-0.5 line-clamp-2">
                              {n.message}
                            </p>
                            <p className="text-[11px] font-mono-tabular text-[#4B5563] dark:text-[#94A3B8] mt-1">
                              {formatDistanceToNow(n.created_at, lang)}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="relative lg:hidden" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => {
                setShowNotifications(false);
                setShowUserMenu((s) => !s);
              }}
              aria-label={t.nav.profile}
              aria-expanded={showUserMenu}
              className="w-8 h-8 rounded-full bg-[#EAEEF4] border border-[#C2CBD9] dark:bg-[#1A222E] dark:border-[#364459] flex items-center justify-center text-[#111827] dark:text-[#F3F4F6] text-xs font-medium cursor-pointer"
            >
              {user?.full_name?.charAt(0)?.toUpperCase() || 'B'}
            </button>

            {showUserMenu && (
              <div className="absolute right-0 top-full mt-2 w-52 bg-white dark:bg-[#131922] rounded-[12px] shadow-[0_12px_32px_rgba(24,20,18,0.12)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.45)] border border-[#DDE3EC] dark:border-[#364459] overflow-hidden z-50">
                <div className="px-3.5 py-2.5 border-b border-[#DDE3EC] dark:border-[#252F3F]">
                  <p className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6] truncate">
                    {user?.full_name}
                  </p>
                  <p className="text-xs text-[#4B5563] dark:text-[#94A3B8] truncate">
                    {t.roles[user?.role] || ''}
                  </p>
                </div>
                <div className="p-1.5 space-y-1">
                  <Link
                    to={profilePath}
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-[8px] text-sm text-[#374151] dark:text-[#CBD5E1] hover:bg-[#EAEEF4] dark:hover:bg-[#1A222E]"
                  >
                    <User className="w-4 h-4" strokeWidth={1.75} />
                    <span>{t.nav.profile}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-[8px] text-sm text-[#A3122D] dark:text-[#FDA4AF] hover:bg-[#FDF2F4] dark:hover:bg-[#2B121B] cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={1.75} />
                    <span>{t.signOut}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
