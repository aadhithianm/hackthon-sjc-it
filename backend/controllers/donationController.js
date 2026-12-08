const Donation = require('../models/Donation');
const User = require('../models/User');
const NotificationService = require('../services/notificationService');
const { asyncHandler, successResponse, errorResponse } = require('../utils/helpers');

// Get donation history
exports.getDonationHistory = asyncHandler(async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const query = req.user.role === 'donor'
      ? { donor: req.user._id }
      : { requester: req.user._id };

    const [donations, total] = await Promise.all([
      Donation.find(query)
        .populate('donor', 'name bloodGroup phone avatar')
        .populate('requester', 'name phone')
        .populate('bloodRequest', 'bloodGroup urgency location')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Donation.countDocuments(query),
    ]);

    return successResponse(res, 200, 'Donation history', {
      donations,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Submit feedback
exports.submitFeedback = asyncHandler(async (req, res) => {
  try {
    const { donationId, rating, comment } = req.validatedBody;

    const donation = await Donation.findById(donationId);
    if (!donation) {
      return errorResponse(res, 404, 'Donation not found');
    }

    if (donation.status !== 'completed') {
      return errorResponse(res, 400, 'Feedback can only be given for completed donations');
    }

    const isDonor = donation.donor.toString() === req.user._id.toString();
    const isRequester = donation.requester.toString() === req.user._id.toString();

    if (!isDonor && !isRequester) {
      return errorResponse(res, 403, 'Not authorized to give feedback for this donation');
    }

    if (isDonor) {
      donation.donorFeedback = { rating, comment, givenAt: new Date() };
      // Update requester's feedback stats
      const requester = await User.findById(donation.requester);
      if (rating === 'positive') requester.positiveFeedback += 1;
      else requester.negativeFeedback += 1;
      requester.reliabilityScore = requester.calculateReliability();
      await requester.save();
    } else {
      donation.requesterFeedback = { rating, comment, givenAt: new Date() };
      // Update donor's feedback stats
      const donor = await User.findById(donation.donor);
      if (rating === 'positive') donor.positiveFeedback += 1;
      else donor.negativeFeedback += 1;
      donor.reliabilityScore = donor.calculateReliability();
      await donor.save();

      // Flag if too many negative feedbacks
      if (donor.negativeFeedback >= 5 && donor.reliabilityScore < 30) {
        await NotificationService.send(
          donor._id,
          'account_status',
          'Low Reliability Score Alert',
          'Your reliability score has dropped significantly. Please improve your donation behavior.',
          {},
          true
        );
      }
    }

    await donation.save();

    return successResponse(res, 200, 'Feedback submitted successfully');
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Get donation by ID
exports.getDonationById = asyncHandler(async (req, res) => {
  try {
    const donation = await Donation.findById(req.params.id)
      .populate('donor', 'name bloodGroup phone avatar location')
      .populate('requester', 'name phone location')
      .populate('bloodRequest', 'bloodGroup urgency location status');

    if (!donation) {
      return errorResponse(res, 404, 'Donation not found');
    }

    return successResponse(res, 200, 'Donation details', { donation });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});
