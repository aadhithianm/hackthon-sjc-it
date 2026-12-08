const User = require('../models/User');
const BloodRequest = require('../models/BloodRequest');
const { getCompatibleGroups } = require('../utils/bloodCompatibility');
const { kmToMeters } = require('../utils/geoUtils');
const { getIO } = require('../config/socket');
const Notification = require('../models/Notification');

class MatchingService {
  /**
   * Find eligible donors for a blood request
   */
  static async findEligibleDonors(bloodRequest) {
    const { bloodGroup, compatibilityMode, location, searchRadius } = bloodRequest;
    const compatibleGroups = getCompatibleGroups(bloodGroup, compatibilityMode);

    const donors = await User.find({
      role: 'donor',
      bloodGroup: { $in: compatibleGroups },
      accountStatus: 'active',
      verificationStatus: 'approved',
      isAvailable: true,
      _id: { $nin: bloodRequest.notifiedDonors.map((d) => d.donor) },
      $or: [
        { nextEligibleDate: null },
        { nextEligibleDate: { $lte: new Date() } },
      ],
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: location.coordinates,
          },
          $maxDistance: kmToMeters(searchRadius),
        },
      },
    }).limit(50);

    return donors;
  }

  /**
   * Broadcast request to eligible donors
   */
  static async broadcastRequest(bloodRequest) {
    const donors = await this.findEligibleDonors(bloodRequest);

    if (donors.length === 0) {
      return { notifiedCount: 0 };
    }

    const io = getIO();

    // Create notifications and notify via socket
    const notificationPromises = donors.map(async (donor) => {
      // Add to notified list
      bloodRequest.notifiedDonors.push({
        donor: donor._id,
        notifiedAt: new Date(),
        response: 'pending',
      });

      // Create notification
      const notification = await Notification.create({
        recipient: donor._id,
        type: 'blood_request',
        title: `${bloodRequest.urgency.toUpperCase()} Blood Request`,
        message: `${bloodRequest.bloodGroup} blood needed. ${bloodRequest.unitsNeeded} unit(s). ${bloodRequest.location.address || 'Nearby location'}`,
        data: {
          requestId: bloodRequest._id,
          bloodGroup: bloodRequest.bloodGroup,
          urgency: bloodRequest.urgency,
          location: bloodRequest.location,
          unitsNeeded: bloodRequest.unitsNeeded,
        },
        isUrgent: bloodRequest.urgency === 'critical',
      });

      // Emit socket event
      io.to(`user_${donor._id}`).emit('request_broadcast', {
        notification,
        request: {
          id: bloodRequest._id,
          bloodGroup: bloodRequest.bloodGroup,
          urgency: bloodRequest.urgency,
          location: bloodRequest.location,
          unitsNeeded: bloodRequest.unitsNeeded,
          expiresAt: bloodRequest.expiresAt,
        },
      });

      return notification;
    });

    await Promise.all(notificationPromises);

    bloodRequest.broadcastCount += 1;
    bloodRequest.lastBroadcastAt = new Date();
    await bloodRequest.save();

    return { notifiedCount: donors.length };
  }

  /**
   * Rebroadcast with expanded search
   */
  static async rebroadcast(bloodRequest, expandToCompatible = false) {
    if (expandToCompatible && bloodRequest.compatibilityMode === 'exact') {
      bloodRequest.compatibilityMode = 'priority';
    }

    if (bloodRequest.broadcastCount >= 2 && bloodRequest.compatibilityMode === 'priority') {
      bloodRequest.compatibilityMode = 'compatible';
    }

    // Expand search radius
    bloodRequest.searchRadius = Math.min(bloodRequest.searchRadius + 5, 50);

    return this.broadcastRequest(bloodRequest);
  }
}

module.exports = MatchingService;
