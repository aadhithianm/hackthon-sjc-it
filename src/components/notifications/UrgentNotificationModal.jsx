import { useNotifications } from '../../context/NotificationContext';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Droplets, MapPin, AlertTriangle } from 'lucide-react';

const UrgentNotificationModal = () => {
  const { urgentNotification, dismissUrgent } = useNotifications();
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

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
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-stone-950/60"
    >
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-stone-200">
        <div className="bg-red-800 p-5 text-white">
          <div className="flex items-center gap-2 text-amber-200 text-xs font-semibold uppercase tracking-wide mb-1">
            <AlertTriangle className="w-4 h-4" />
            <span>{t.urgency.critical}</span>
          </div>
          <h2 id="urgent-alert-title" className="text-lg font-bold">
            {urgentNotification.title}
          </h2>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-stone-700">{urgentNotification.message}</p>

          {payload.blood_group && (
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-800 font-bold text-sm">
                <Droplets className="w-4 h-4" />
                {payload.blood_group}
              </span>
              {payload.distance_km !== undefined && (
                <span className="text-xs font-medium text-stone-600">
                  {payload.distance_km} km away
                </span>
              )}
            </div>
          )}

          {payload.locality && (
            <div className="flex items-center gap-2 text-xs text-stone-600">
              <MapPin className="w-4 h-4 text-stone-400" />
              <span>
                {payload.hospital_name ? `${payload.hospital_name} — ` : ''}
                {payload.locality}
              </span>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={handleGoToAction}
              className="flex-1 py-2.5 px-4 bg-red-700 text-white rounded-lg text-sm font-semibold hover:bg-red-800"
            >
              {user?.role === 'donor' ? t.actions.iCanDonate : t.nav.dashboard}
            </button>
            <button
              type="button"
              onClick={dismissUrgent}
              className="py-2.5 px-4 border border-stone-300 text-stone-700 rounded-lg text-sm font-medium hover:bg-stone-50"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UrgentNotificationModal;
