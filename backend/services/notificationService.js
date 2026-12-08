const Notification = require('../models/Notification');
const { getIO } = require('../config/socket');

class NotificationService {
  /**
   * Create and send notification
   */
  static async send(recipientId, type, title, message, data = {}, isUrgent = false) {
    const notification = await Notification.create({
      recipient: recipientId,
      type,
      title,
      message,
      data,
      isUrgent,
    });

    // Emit via socket
    try {
      const io = getIO();
      io.to(`user_${recipientId}`).emit('system_notification', notification);
    } catch (e) {
      // Socket may not be initialized in tests
    }

    return notification;
  }

  /**
   * Get user's notifications
   */
  static async getUserNotifications(userId, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [notifications, total] = await Promise.all([
      Notification.find({ recipient: userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Notification.countDocuments({ recipient: userId }),
    ]);

    const unreadCount = await Notification.countDocuments({
      recipient: userId,
      isRead: false,
    });

    return {
      notifications,
      total,
      unreadCount,
      page,
      pages: Math.ceil(total / limit),
    };
  }

  /**
   * Mark notification as read
   */
  static async markAsRead(notificationId, userId) {
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, recipient: userId },
      { isRead: true, readAt: new Date() },
      { new: true }
    );

    return notification;
  }

  /**
   * Mark all as read
   */
  static async markAllAsRead(userId) {
    await Notification.updateMany(
      { recipient: userId, isRead: false },
      { isRead: true, readAt: new Date() }
    );
  }
}

module.exports = NotificationService;
