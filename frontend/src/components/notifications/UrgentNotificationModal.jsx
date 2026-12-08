import { motion, AnimatePresence } from 'framer-motion';
import { useNotifications } from '../../context/NotificationContext';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Droplets, X, MapPin, Clock, AlertTriangle } from 'lucide-react';

const UrgentNotificationModal = () => {
  const { urgentNotification, dismissUrgent } = useNotifications();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!urgentNotification) return null;

  const handleAccept = () => {
    if (urgentNotification.data?.requestId) {
      navigate(`/donor/requests`);
    }
    dismissUrgent();
  };

  return (
    <AnimatePresence>
      {urgentNotification && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.8, y: 50 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.8, y: 50 }}
            className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-md w-full overflow-hidden"
          >
            {/* Header with pulsing animation */}
            <div className="bg-gradient-to-r from-red-600 to-red-800 p-6 relative overflow-hidden">
              <div className="absolute inset-0 opacity-20">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                  <div className="w-32 h-32 rounded-full border-4 border-white animate-ping" />
                </div>
              </div>
              <div className="relative flex items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center">
                  <Droplets className="w-8 h-8 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <AlertTriangle className="w-4 h-4 text-yellow-300" />
                    <span className="text-yellow-300 text-xs font-bold uppercase tracking-wider">
                      Urgent
                    </span>
                  </div>
                  <h2 className="text-white text-xl font-bold">{urgentNotification.title}</h2>
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="p-6">
              <p className="text-slate-600 dark:text-slate-400 mb-4">
                {urgentNotification.message}
              </p>

              {urgentNotification.data?.bloodGroup && (
                <div className="flex items-center gap-4 mb-4">
                  <div className="flex items-center gap-2 bg-red-50 dark:bg-red-950/50 px-4 py-2 rounded-xl">
                    <Droplets className="w-5 h-5 text-red-600" />
                    <span className="font-bold text-red-600 text-lg">
                      {urgentNotification.data.bloodGroup}
                    </span>
                  </div>
                  {urgentNotification.data?.urgency && (
                    <span className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase badge-${urgentNotification.data.urgency}`}>
                      {urgentNotification.data.urgency}
                    </span>
                  )}
                </div>
              )}

              {urgentNotification.data?.location?.address && (
                <div className="flex items-center gap-2 text-sm text-slate-500 mb-4">
                  <MapPin className="w-4 h-4" />
                  <span>{urgentNotification.data.location.address}</span>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 mt-6">
                {user?.role === 'donor' && urgentNotification.type === 'blood_request' && (
                  <button
                    onClick={handleAccept}
                    className="flex-1 py-3 bg-gradient-primary text-white rounded-xl font-semibold hover:opacity-90 transition-opacity"
                  >
                    View & Accept
                  </button>
                )}
                <button
                  onClick={dismissUrgent}
                  className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default UrgentNotificationModal;
