const User = require('../models/User');
const LocationService = require('../services/locationService');
const { asyncHandler, successResponse, errorResponse } = require('../utils/helpers');

// Update profile
exports.updateProfile = asyncHandler(async (req, res) => {
  try {
    const updates = req.validatedBody;
    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    return successResponse(res, 200, 'Profile updated successfully', { user });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Upload document
exports.uploadDocument = asyncHandler(async (req, res) => {
  try {
    if (!req.file) {
      return errorResponse(res, 400, 'No file uploaded');
    }

    const docType = req.body.documentType;
    if (!['medical_certificate', 'hospital_document', 'license'].includes(docType)) {
      return errorResponse(res, 400, 'Invalid document type');
    }

    const user = await User.findById(req.user._id);
    user.documents.push({
      type: docType,
      url: req.file.path,
      publicId: req.file.filename,
      uploadedAt: new Date(),
      status: 'pending',
    });
    await user.save();

    return successResponse(res, 200, 'Document uploaded successfully', {
      documents: user.documents,
    });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Update location
exports.updateLocation = asyncHandler(async (req, res) => {
  try {
    const { coordinates, address } = req.body;
    if (!coordinates || coordinates.length !== 2) {
      return errorResponse(res, 400, 'Valid coordinates are required');
    }

    const location = await LocationService.updateLocation(
      req.user._id,
      coordinates,
      address
    );

    return successResponse(res, 200, 'Location updated', { location });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Toggle availability (donor only)
exports.toggleAvailability = asyncHandler(async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    user.isAvailable = !user.isAvailable;
    await user.save();

    return successResponse(res, 200, `Availability ${user.isAvailable ? 'enabled' : 'disabled'}`, {
      isAvailable: user.isAvailable,
    });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Get donor profile (public)
exports.getDonorProfile = asyncHandler(async (req, res) => {
  try {
    const donor = await User.findById(req.params.id).select(
      'name bloodGroup isAvailable reliabilityScore totalDonations verificationStatus location avatar'
    );

    if (!donor || donor.role !== 'donor') {
      return errorResponse(res, 404, 'Donor not found');
    }

    return successResponse(res, 200, 'Donor profile', { donor });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});
