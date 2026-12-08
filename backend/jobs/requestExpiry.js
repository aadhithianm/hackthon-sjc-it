const cron = require('node-cron');
const BloodRequest = require('../models/BloodRequest');
const MatchingService = require('../services/matchingService');
const NotificationService = require('../services/notificationService');
const { getIO } = require('../config/socket');

/**
 * Request expiry job — runs every minute
 * Handles:
 * 1. Expiring old requests
 * 2. Rebroadcasting at 3min, 6min, 9min intervals
 */
const startExpiryJob = () => {
  cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();

      // 1. Expire old requests
      const expiredRequests = await BloodRequest.find({
        status: 'pending',
        expiresAt: { $lte: now },
      });

      for (const request of expiredRequests) {
        request.status = 'expired';
        await request.save();

        // Notify requester
        await NotificationService.send(
          request.requester,
          'request_expired',
          'Blood Request Expired',
          `Your request for ${request.bloodGroup} has expired. You can create a new request.`,
          { requestId: request._id }
        );

        // Notify via socket
        try {
          const io = getIO();
          io.to(`user_${request.requester}`).emit('request_expired', {
            requestId: request._id,
          });
        } catch (e) {
          // Socket may not be initialized
        }
      }

      // 2. Rebroadcast active requests
      const activeRequests = await BloodRequest.find({
        status: 'pending',
        expiresAt: { $gt: now },
      });

      for (const request of activeRequests) {
        const minutesSinceCreation = (now - request.createdAt) / (1000 * 60);

        // Rebroadcast at 3, 6, 9 minutes
        if (
          (minutesSinceCreation >= 3 && request.broadcastCount === 1) ||
          (minutesSinceCreation >= 6 && request.broadcastCount === 2) ||
          (minutesSinceCreation >= 9 && request.broadcastCount === 3)
        ) {
          const expandToCompatible = minutesSinceCreation >= 6;
          await MatchingService.rebroadcast(request, expandToCompatible);
          console.log(
            `Rebroadcast request ${request._id} (broadcast #${request.broadcastCount})`
          );
        }
      }
    } catch (error) {
      console.error('Expiry job error:', error.message);
    }
  });

  console.log('Request expiry job started');
};

module.exports = { startExpiryJob };
