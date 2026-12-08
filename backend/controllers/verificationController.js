const User = require('../models/User');
const NotificationService = require('../services/notificationService');
const { sendVerificationStatusEmail } = require('../utils/emailService');
const { asyncHandler, successResponse, errorResponse } = require('../utils/helpers');

// Get pending verifications
exports.getPendingVerifications = asyncHandler(async (req, res) => {
  try {
    const { role, page = 1, limit = 10 } = req.query;
    const query = { verificationStatus: 'pending' };
    if (role) query.role = role;

    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find(query)
        .select('name email phone role documents verificationStatus createdAt bloodGroup hospitalName licenseNumber')
        .sort({ createdAt: 1 })
        .skip(skip)
        .limit(parseInt(limit)),
      User.countDocuments(query),
    ]);

    return successResponse(res, 200, 'Pending verifications', {
      users,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Update verification status
exports.updateVerification = asyncHandler(async (req, res) => {
  try {
    const { userId, status, reason } = req.validatedBody;

    const user = await User.findById(userId);
    if (!user) {
      return errorResponse(res, 404, 'User not found');
    }

    user.verificationStatus = status;

    // Update document statuses
    if (user.documents.length > 0) {
      user.documents.forEach((doc) => {
        doc.status = status;
      });
    }

    await user.save();

    // Send notification
    await NotificationService.send(
      userId,
      'verification_update',
      `Account ${status === 'approved' ? 'Approved' : 'Rejected'}`,
      status === 'approved'
        ? 'Your account has been verified. You now have full access.'
        : `Your verification was rejected. ${reason || 'Please re-upload your documents.'}`,
      { status, reason },
      true
    );

    // Send email
    await sendVerificationStatusEmail(user.email, user.name, status);

    return successResponse(res, 200, `User verification ${status}`, { user });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Verify document
exports.verifyDocument = asyncHandler(async (req, res) => {
  try {
    const { userId, documentIndex, status } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return errorResponse(res, 404, 'User not found');
    }

    if (!user.documents[documentIndex]) {
      return errorResponse(res, 404, 'Document not found');
    }

    user.documents[documentIndex].status = status;
    await user.save();

    return successResponse(res, 200, `Document ${status}`, {
      document: user.documents[documentIndex],
    });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});
