import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { notificationService } from '../services/notificationService';
import { useAuth } from './AuthContext';

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const userId = user?.id;
  const [notifications, setNotifications] = useState([]);
  const [urgentNotification, setUrgentNotification] = useState(null);

  const loadNotifications = useCallback(async () => {
    if (!isAuthenticated || !userId) return;
    try {
      const items = await notificationService.getNotifications(userId, 25);
      setNotifications(items);
    } catch (error) {
      console.error('Failed to load notifications:', error);
    }
  }, [isAuthenticated, userId]);

  useEffect(() => {
    if (!isAuthenticated || !userId) {
      return undefined;
    }

    let active = true;
    notificationService
      .getNotifications(userId, 25)
      .then((items) => {
        if (active) setNotifications(items);
      })
      .catch((error) => {
        console.error('Failed to load notifications:', error);
      });

    const unsubscribe = notificationService.subscribeToUserNotifications(userId, (incoming) => {
      setNotifications((prev) => {
        if (prev.some((n) => n.id === incoming.id)) return prev;
        return [incoming, ...prev];
      });
      if (incoming.is_urgent) {
        setUrgentNotification(incoming);
      }
    });

    const pollInterval = setInterval(loadNotifications, 30000);

    return () => {
      active = false;
      unsubscribe();
      clearInterval(pollInterval);
    };
  }, [isAuthenticated, userId, loadNotifications]);

  const visibleNotifications = isAuthenticated && userId ? notifications : [];
  const unreadCount = visibleNotifications.filter((n) => !n.is_read).length;

  const markAsRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    if (!userId) return;
    try {
      await notificationService.markAllAsRead(userId);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  };

  const dismissUrgent = () => setUrgentNotification(null);

  return (
    <NotificationContext.Provider
      value={{
        notifications: visibleNotifications,
        unreadCount,
        urgentNotification,
        loadNotifications,
        markAsRead,
        markAllAsRead,
        dismissUrgent,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
};

export default NotificationContext;
