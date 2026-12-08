import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useLanguage } from '../../context/LanguageContext';
import { Bell, X, Languages, Droplets } from 'lucide-react';
import { formatDistanceToNow } from '../../utils/dateUtils';

const Header = () => {
  const { user } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const { lang, toggleLang, t } = useLanguage();
  const [showNotifications, setShowNotifications] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-[#F4F6F9]/95 backdrop-blur-sm border-b border-[#DDE3EC]">
      <div className="flex items-center justify-between px-4 lg:px-8 h-16">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="lg:hidden w-8 h-8 rounded-[8px] bg-[#A3122D] flex items-center justify-center flex-shrink-0">
            <Droplets className="w-4 h-4 text-white" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <span className="lg:hidden font-display font-semibold text-base text-[#111827] truncate block">
              {t.brand}
            </span>
            <p className="hidden lg:block text-xs font-medium text-[#374151]">{t.cityTag}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLang}
            aria-label="Switch language"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[8px] border border-[#C2CBD9] bg-white text-xs font-medium text-[#111827] hover:bg-[#EAEEF4] cursor-pointer"
          >
            <Languages className="w-3.5 h-3.5 text-[#374151]" strokeWidth={1.75} />
            <span>{t.languageLabel}</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowNotifications((s) => !s)}
              aria-label={t.nav.notifications}
              aria-expanded={showNotifications}
              className="h-9 w-9 inline-flex items-center justify-center rounded-[8px] border border-[#DDE3EC] bg-white text-[#374151] hover:bg-[#EAEEF4] relative cursor-pointer"
            >
              <Bell className="w-4 h-4" strokeWidth={1.75} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-[#A3122D] text-white text-[10px] font-medium font-mono-tabular rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-[12px] shadow-[0_12px_32px_rgba(24,20,18,0.12)] border border-[#DDE3EC] overflow-hidden z-50">
                <div className="flex items-center justify-between px-4 py-3 border-b border-[#DDE3EC]">
                  <h2 className="font-medium text-sm text-[#111827]">{t.nav.notifications}</h2>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllAsRead}
                        className="text-xs font-medium text-[#A3122D] hover:underline"
                      >
                        {t.actions.markAllRead}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowNotifications(false)}
                      aria-label={t.actions.close}
                      className="p-1 rounded-[6px] hover:bg-[#EAEEF4]"
                    >
                      <X className="w-4 h-4 text-[#374151]" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-[#DDE3EC]">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-sm text-[#4B5563]">
                      {t.common.noNotifications}
                    </div>
                  ) : (
                    notifications.slice(0, 12).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => markAsRead(n.id)}
                        className={`w-full text-left p-3.5 hover:bg-[#F4F6F9] transition-colors ${
                          !n.is_read ? 'bg-[#FDF2F4]' : ''
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                              n.is_read ? 'bg-[#C2CBD9]' : 'bg-[#A3122D]'
                            }`}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-[#111827]">{n.title}</p>
                            <p className="text-xs text-[#374151] mt-0.5 line-clamp-2">{n.message}</p>
                            <p className="text-[11px] font-mono-tabular text-[#4B5563] mt-1">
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

          <div
            aria-hidden="true"
            className="lg:hidden w-8 h-8 rounded-full bg-[#EAEEF4] border border-[#C2CBD9] flex items-center justify-center text-[#111827] text-xs font-medium"
          >
            {user?.full_name?.charAt(0)?.toUpperCase() || 'B'}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
