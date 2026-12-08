import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Banner } from '../ui/Banner';
import { Button } from '../ui/Button';

const UrgentNotificationBanner = () => {
  const { urgentNotification, dismissUrgent } = useNotifications();
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  if (!urgentNotification) return null;

  const payload = urgentNotification.payload || {};

  const handleAction = () => {
    if (user?.role === 'donor') {
      navigate('/donor/requests');
    } else if (user?.role === 'requester') {
      navigate('/requester');
    } else if (user?.role === 'coordinator') {
      navigate('/coordinator');
    }
    dismissUrgent();
  };

  const parts = [
    urgentNotification.message,
    payload.blood_group ? payload.blood_group : null,
    payload.hospital_name || payload.locality || null,
    payload.distance_km !== undefined ? `${payload.distance_km} ${t.common.kmAway}` : null,
  ].filter(Boolean);

  return (
    <Banner
      variant="signal"
      role="alert"
      title={`${t.urgency.critical}: ${urgentNotification.title}`}
      message={parts.join(' · ')}
      dismissLabel={t.actions.close}
      onDismiss={dismissUrgent}
      action={
        <Button
          size="sm"
          onClick={handleAction}
          className="bg-white text-[#0E1210] border-white hover:bg-[#F1F2EE]"
        >
          {user?.role === 'donor' ? t.actions.accept : t.nav.dashboard}
        </Button>
      }
    />
  );
};

export default UrgentNotificationBanner;
