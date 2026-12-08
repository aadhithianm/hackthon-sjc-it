import { useEffect } from 'react';
import { useNotifications } from '../../context/NotificationContext';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Droplets, MapPin, AlertTriangle } from 'lucide-react';

const UrgentNotificationModal = () => {
  const { urgentNotification, dismissUrgent } = useNotifications();
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    if (!urgentNotification) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') dismissUrgent();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [urgentNotification, dismissUrgent]);

  if (!urgentNotification) return null;

  const payload = urgentNotification.payload || {};

  const handleGoToAction = () => {
    if (user?.role === 'donor') {
      navigate('/donor/requests');
    } else if (user?.role === 'requester') {
      navigate('/requester');
    } else if (user?.role === 'coordinator') {
      navigate('/coordinator');
    }
    dismissUrgent();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="urgent-alert-title"
      onClick={dismissUrgent}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#111827]/60 dark:bg-black/75"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#131922] rounded-[14px] shadow-[0_16px_40px_rgba(24,20,18,0.18)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.6)] max-w-md w-full overflow-hidden border border-[#DDE3EC] dark:border-[#364459]"
      >
        <div className="bg-[#A3122D] dark:bg-[#9F1239] p-5 text-white">
          <div className="flex items-center gap-2 text-[#FDE68A] text-xs font-medium mb-1">
            <AlertTriangle className="w-4 h-4" strokeWidth={1.75} />
            <span>{t.urgency.critical}</span>
          </div>
          <h2 id="urgent-alert-title" className="font-display text-lg font-semibold">
            {urgentNotification.title}
          </h2>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-[#374151] dark:text-[#CBD5E1]">{urgentNotification.message}</p>

          {payload.blood_group && (
            <div className="flex items-center gap-3">
              <Badge variant="critical" className="font-mono-tabular px-2.5 py-1 text-xs">
                <Droplets className="w-3.5 h-3.5" strokeWidth={1.75} />
                {payload.blood_group}
              </Badge>
              {payload.distance_km !== undefined && (
                <span className="text-xs font-mono-tabular text-[#374151] dark:text-[#CBD5E1]">
                  {payload.distance_km} {t.common.kmAway}
                </span>
              )}
            </div>
          )}

          {payload.locality && (
            <div className="flex items-center gap-2 text-xs text-[#374151] dark:text-[#CBD5E1]">
              <MapPin className="w-4 h-4 text-[#4B5563] dark:text-[#94A3B8] flex-shrink-0" strokeWidth={1.75} />
              <span>
                {payload.hospital_name ? `${payload.hospital_name} · ` : ''}
                {payload.locality}
              </span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <Button onClick={handleGoToAction} className="flex-1 min-h-11">
              {user?.role === 'donor' ? t.actions.iCanDonate : t.nav.dashboard}
            </Button>
            <Button variant="outline" onClick={dismissUrgent} className="min-h-11">
              {t.actions.close}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UrgentNotificationModal;
