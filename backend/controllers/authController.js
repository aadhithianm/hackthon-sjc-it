const AuthService = require('../services/authService');
const { asyncHandler, successResponse, errorResponse } = require('../utils/helpers');

// Register
exports.register = asyncHandler(async (req, res) => {
  try {
    const result = await AuthService.register(req.validatedBody);
    return successResponse(res, 201, result.message, result.user);
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Login - Step 1
exports.login = asyncHandler(async (req, res) => {
  try {
    const { emailOrPhone, password } = req.validatedBody;
    const result = await AuthService.login(emailOrPhone, password);
    return successResponse(res, 200, result.message, {
      userId: result.userId,
      email: result.email,
    });
  } catch (error) {
    return errorResponse(res, 401, error.message);
  }
});

// Login - Step 2: Verify OTP
exports.verifyOTP = asyncHandler(async (req, res) => {
  try {
    const { emailOrPhone, otp } = req.validatedBody;
    const result = await AuthService.verifyLoginOTP(emailOrPhone, otp);
    return successResponse(res, 200, 'Login successful', result);
  } catch (error) {
    return errorResponse(res, 401, error.message);
  }
});

// Forgot Password
exports.forgotPassword = asyncHandler(async (req, res) => {
  try {
    const result = await AuthService.forgotPassword(req.validatedBody.email);
    return successResponse(res, 200, result.message);
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Reset Password
exports.resetPassword = asyncHandler(async (req, res) => {
  try {
    const { email, otp, newPassword } = req.validatedBody;
    const result = await AuthService.resetPassword(email, otp, newPassword);
    return successResponse(res, 200, result.message);
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Get current user
exports.getMe = asyncHandler(async (req, res) => {
  return successResponse(res, 200, 'User profile', {
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      phone: req.user.phone,
      role: req.user.role,
      bloodGroup: req.user.bloodGroup,
      verificationStatus: req.user.verificationStatus,
      accountStatus: req.user.accountStatus,
      isAvailable: req.user.isAvailable,
      avatar: req.user.avatar,
      location: req.user.location,
      emailVerified: req.user.emailVerified,
      phoneVerified: req.user.phoneVerified,
      documents: req.user.documents,
      totalDonations: req.user.totalDonations,
      reliabilityScore: req.user.reliabilityScore,
      lastDonationDate: req.user.lastDonationDate,
      nextEligibleDate: req.user.nextEligibleDate,
      hospitalName: req.user.hospitalName,
      licenseNumber: req.user.licenseNumber,
      createdAt: req.user.createdAt,
    },
  });
});
