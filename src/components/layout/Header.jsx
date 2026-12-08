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
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-stone-200">
      <div className="flex items-center justify-between px-4 lg:px-6 h-16">
        <div className="flex items-center gap-2.5">
          <div className="lg:hidden w-8 h-8 rounded-lg bg-red-700 flex items-center justify-center">
            <Droplets className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="lg:hidden font-bold text-stone-900">{t.brand}</span>
            <p className="hidden lg:block text-xs font-medium text-stone-500">{t.cityTag}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={toggleLang}
            aria-label="Toggle language"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{t.languageLabel}</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowNotifications((s) => !s)}
              aria-label={t.nav.notifications}
              aria-expanded={showNotifications}
              className="p-2 rounded-lg hover:bg-stone-100 text-stone-600 relative focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 bg-red-700 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-xl border border-stone-200 overflow-hidden z-50">
                <div className="flex items-center justify-between px-4 py-3 border-b border-stone-200">
                  <h3 className="font-semibold text-sm text-stone-900">{t.nav.notifications}</h3>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllAsRead}
                        className="text-xs font-medium text-red-700 hover:underline"
                      >
                        {t.actions.markAllRead}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowNotifications(false)}
                      aria-label="Close notifications"
                      className="p-1 rounded hover:bg-stone-100"
                    >
                      <X className="w-4 h-4 text-stone-500" />
                    </button>
                  </div>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-stone-100">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-sm text-stone-500">
                      {t.common.noNotifications}
                    </div>
                  ) : (
                    notifications.slice(0, 12).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => markAsRead(n.id)}
                        className={`w-full text-left p-3.5 hover:bg-stone-50 transition-colors ${
                          !n.is_read ? 'bg-red-50/60' : ''
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                              n.is_read ? 'bg-stone-300' : 'bg-red-700'
                            }`}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-stone-900">{n.title}</p>
                            <p className="text-xs text-stone-600 mt-0.5 line-clamp-2">{n.message}</p>
                            <p className="text-[11px] text-stone-400 mt-1">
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

          <div className="lg:hidden w-8 h-8 rounded-full bg-red-700 flex items-center justify-center text-white text-xs font-bold">
            {user?.full_name?.charAt(0)?.toUpperCase() || 'B'}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
