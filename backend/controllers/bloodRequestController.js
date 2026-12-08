const BloodRequest = require('../models/BloodRequest');
const Donation = require('../models/Donation');
const User = require('../models/User');
const MatchingService = require('../services/matchingService');
const NotificationService = require('../services/notificationService');
const { getIO } = require('../config/socket');
const { asyncHandler, successResponse, errorResponse } = require('../utils/helpers');

// Create blood request
exports.createRequest = asyncHandler(async (req, res) => {
  try {
    const data = req.validatedBody;

    // Verify requester is verified
    if (req.user.verificationStatus !== 'approved') {
      return errorResponse(res, 403, 'Your account must be verified to create requests');
    }

    // Set expiry (15 minutes for critical, 12 for urgent, 10 for normal)
    const expiryMinutes = data.urgency === 'critical' ? 15 : data.urgency === 'urgent' ? 12 : 10;
    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

    const bloodRequest = await BloodRequest.create({
      ...data,
      requester: req.user._id,
      expiresAt,
      location: {
        type: 'Point',
        coordinates: data.location.coordinates,
        address: data.location.address || '',
      },
    });

    // Broadcast to eligible donors
    const { notifiedCount } = await MatchingService.broadcastRequest(bloodRequest);

    return successResponse(res, 201, `Blood request created. ${notifiedCount} donor(s) notified.`, {
      request: bloodRequest,
      notifiedCount,
    });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Accept blood request (donor)
exports.acceptRequest = asyncHandler(async (req, res) => {
  try {
    const request = await BloodRequest.findById(req.params.id);

    if (!request) {
      return errorResponse(res, 404, 'Request not found');
    }

    if (request.status !== 'pending') {
      return errorResponse(res, 400, 'Request is no longer available');
    }

    if (request.expiresAt < new Date()) {
      return errorResponse(res, 400, 'Request has expired');
    }

    // Check donor eligibility
    if (!req.user.isDonorEligible()) {
      return errorResponse(res, 403, 'You are not eligible to accept requests');
    }

    // Accept — first come first served
    request.status = 'accepted';
    request.acceptedDonor = req.user._id;

    // Update notified donors list
    const notifiedDonor = request.notifiedDonors.find(
      (d) => d.donor.toString() === req.user._id.toString()
    );
    if (notifiedDonor) {
      notifiedDonor.response = 'accepted';
    }

    await request.save();

    // Create donation record
    const donation = await Donation.create({
      donor: req.user._id,
      requester: request.requester,
      bloodRequest: request._id,
      bloodGroup: request.bloodGroup,
      status: 'scheduled',
    });

    // Notify requester
    await NotificationService.send(
      request.requester,
      'request_accepted',
      'Donor Found!',
      `${req.user.name} has accepted your blood request for ${request.bloodGroup}.`,
      { requestId: request._id, donorId: req.user._id },
      true
    );

    // Notify other donors that request is taken
    const io = getIO();
    io.to(`request_${request._id}`).emit('request_accepted', {
      requestId: request._id,
      acceptedBy: req.user._id,
    });

    return successResponse(res, 200, 'Request accepted successfully', {
      request,
      donation,
    });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Update request status
exports.updateRequestStatus = asyncHandler(async (req, res) => {
  try {
    const { status } = req.validatedBody;
    const request = await BloodRequest.findById(req.params.id);

    if (!request) {
      return errorResponse(res, 404, 'Request not found');
    }

    // Only requester, accepted donor, or admin can update
    const isAuthorized =
      request.requester.toString() === req.user._id.toString() ||
      (request.acceptedDonor && request.acceptedDonor.toString() === req.user._id.toString()) ||
      req.user.role === 'admin';

    if (!isAuthorized) {
      return errorResponse(res, 403, 'Not authorized to update this request');
    }

    request.status = status;

    if (status === 'completed') {
      request.completedAt = new Date();

      // Update donation
      const donation = await Donation.findOne({ bloodRequest: request._id });
      if (donation) {
        donation.status = 'completed';
        donation.completedAt = new Date();
        await donation.save();
      }

      // Update donor stats
      if (request.acceptedDonor) {
        const donor = await User.findById(request.acceptedDonor);
        donor.totalDonations += 1;
        donor.lastDonationDate = new Date();
        donor.nextEligibleDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000); // 90 days
        await donor.save();
      }
    }

    if (status === 'in_progress') {
      const donation = await Donation.findOne({ bloodRequest: request._id });
      if (donation) {
        donation.status = 'in_progress';
        await donation.save();
      }
    }

    await request.save();

    return successResponse(res, 200, `Request status updated to ${status}`, { request });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Get my requests
exports.getMyRequests = asyncHandler(async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const query = { requester: req.user._id };
    if (status) query.status = status;

    const skip = (page - 1) * limit;

    const [requests, total] = await Promise.all([
      BloodRequest.find(query)
        .populate('acceptedDonor', 'name phone bloodGroup location avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      BloodRequest.countDocuments(query),
    ]);

    return successResponse(res, 200, 'My requests', {
      requests,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Get donor requests (requests sent to me)
exports.getDonorRequests = asyncHandler(async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const query = {
      'notifiedDonors.donor': req.user._id,
    };
    if (status) query.status = status;

    const skip = (page - 1) * limit;

    const [requests, total] = await Promise.all([
      BloodRequest.find(query)
        .populate('requester', 'name phone location')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      BloodRequest.countDocuments(query),
    ]);

    return successResponse(res, 200, 'Donor requests', {
      requests,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Get request by ID
exports.getRequestById = asyncHandler(async (req, res) => {
  try {
    const request = await BloodRequest.findById(req.params.id)
      .populate('requester', 'name phone email location avatar')
      .populate('acceptedDonor', 'name phone email bloodGroup location avatar');

    if (!request) {
      return errorResponse(res, 404, 'Request not found');
    }

    return successResponse(res, 200, 'Request details', { request });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Get all requests (admin/hospital)
exports.getAllRequests = asyncHandler(async (req, res) => {
  try {
    const { status, urgency, bloodGroup, page = 1, limit = 10 } = req.query;
    const query = {};
    if (status) query.status = status;
    if (urgency) query.urgency = urgency;
    if (bloodGroup) query.bloodGroup = bloodGroup;

    const skip = (page - 1) * limit;

    const [requests, total] = await Promise.all([
      BloodRequest.find(query)
        .populate('requester', 'name phone email')
        .populate('acceptedDonor', 'name phone email bloodGroup')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      BloodRequest.countDocuments(query),
    ]);

    return successResponse(res, 200, 'All requests', {
      requests,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});
