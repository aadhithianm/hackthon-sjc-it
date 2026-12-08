const NotificationService = require('../services/notificationService');
const { asyncHandler, successResponse, errorResponse } = require('../utils/helpers');

// Get notifications
exports.getNotifications = asyncHandler(async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const result = await NotificationService.getUserNotifications(
      req.user._id,
      parseInt(page),
      parseInt(limit)
    );

    return successResponse(res, 200, 'Notifications', result);
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Mark as read
exports.markAsRead = asyncHandler(async (req, res) => {
  try {
    const notification = await NotificationService.markAsRead(
      req.params.id,
      req.user._id
    );

    if (!notification) {
      return errorResponse(res, 404, 'Notification not found');
    }

    return successResponse(res, 200, 'Notification marked as read');
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Mark all as read
exports.markAllAsRead = asyncHandler(async (req, res) => {
  try {
    await NotificationService.markAllAsRead(req.user._id);
    return successResponse(res, 200, 'All notifications marked as read');
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});
