const User = require('../models/User');
const BloodRequest = require('../models/BloodRequest');
const Donation = require('../models/Donation');
const AdminLog = require('../models/AdminLog');
const NotificationService = require('../services/notificationService');
const { asyncHandler, successResponse, errorResponse } = require('../utils/helpers');

// ─── Helper: Log admin action ──────────────────────────────
const logAction = async (adminId, action, targetType, targetId, targetName, details, meta, ip) => {
  try {
    await AdminLog.create({
      admin: adminId,
      action,
      targetType,
      targetId,
      targetName,
      details,
      metadata: meta || {},
      ipAddress: ip || '',
    });
  } catch (e) {
    console.error('Admin log error:', e.message);
  }
};

// ─── System Overview (enhanced) ────────────────────────────
exports.getSystemOverview = asyncHandler(async (req, res) => {
  try {
    const [
      totalUsers,
      activeDonors,
      totalHospitals,
      totalRequests,
      completedDonations,
      pendingVerifications,
      activeRequests,
      totalRequesters,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'donor', accountStatus: 'active', isAvailable: true }),
      User.countDocuments({ role: 'hospital' }),
      BloodRequest.countDocuments(),
      Donation.countDocuments({ status: 'completed' }),
      User.countDocuments({ verificationStatus: 'pending' }),
      BloodRequest.countDocuments({ status: { $in: ['pending', 'accepted', 'in_progress'] } }),
      User.countDocuments({ role: 'requester' }),
    ]);

    // Blood group distribution
    const bloodGroupStats = await User.aggregate([
      { $match: { role: 'donor', bloodGroup: { $ne: null } } },
      { $group: { _id: '$bloodGroup', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    // Monthly donation activity (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const monthlyDonations = await Donation.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Request success rate
    const requestStats = await BloodRequest.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    // Urgency distribution
    const urgencyStats = await BloodRequest.aggregate([
      { $group: { _id: '$urgency', count: { $sum: 1 } } },
    ]);

    // Donor activity by location (top cities)
    const locationStats = await User.aggregate([
      { $match: { role: 'donor', 'location.address': { $ne: '' } } },
      {
        $group: {
          _id: '$location.address',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    // Recent registrations
    const recentRegistrations = await User.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .select('name email role createdAt verificationStatus bloodGroup accountStatus');

    // Recent admin activity
    const recentActivity = await AdminLog.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('admin', 'name email');

    return successResponse(res, 200, 'System overview', {
      stats: {
        totalUsers,
        activeDonors,
        totalHospitals,
        totalRequests,
        completedDonations,
        pendingVerifications,
        activeRequests,
        totalRequesters,
      },
      bloodGroupStats,
      monthlyDonations,
      requestStats,
      urgencyStats,
      locationStats,
      recentRegistrations,
      recentActivity,
    });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// ─── Get All Users (advanced filtering) ────────────────────
exports.getAllUsers = asyncHandler(async (req, res) => {
  try {
    const {
      role,
      status,
      verificationStatus,
      bloodGroup,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 10,
    } = req.query;

    const query = {};
    if (role) query.role = role;
    if (status) query.accountStatus = status;
    if (verificationStatus) query.verificationStatus = verificationStatus;
    if (bloodGroup) query.bloodGroup = bloodGroup;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [users, total] = await Promise.all([
      User.find(query)
        .select('-password')
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit)),
      User.countDocuments(query),
    ]);

    return successResponse(res, 200, 'All users', {
      users,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
    });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// ─── Create User (admin) ──────────────────────────────────
exports.createUser = asyncHandler(async (req, res) => {
  try {
    const { name, email, phone, password, role, bloodGroup, hospitalName, licenseNumber } = req.body;

    const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
    if (existingUser) {
      return errorResponse(res, 400, 'Email or phone already registered');
    }

    const user = await User.create({
      name,
      email,
      phone,
      password,
      role,
      bloodGroup,
      hospitalName,
      licenseNumber,
      verificationStatus: 'approved',
      emailVerified: true,
      phoneVerified: true,
    });

    await logAction(req.user._id, 'user_created', 'user', user._id, user.name, `Created ${role} user`, { role, email }, req.ip);

    return successResponse(res, 201, 'User created', { user });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// ─── Update User ──────────────────────────────────────────
exports.updateUser = asyncHandler(async (req, res) => {
  try {
    const { name, email, phone, role, bloodGroup, hospitalName, licenseNumber, accountStatus, verificationStatus } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) return errorResponse(res, 404, 'User not found');

    if (name) user.name = name;
    if (email) user.email = email;
    if (phone) user.phone = phone;
    if (role) user.role = role;
    if (bloodGroup) user.bloodGroup = bloodGroup;
    if (hospitalName) user.hospitalName = hospitalName;
    if (licenseNumber) user.licenseNumber = licenseNumber;
    if (accountStatus) user.accountStatus = accountStatus;
    if (verificationStatus) user.verificationStatus = verificationStatus;

    await user.save();

    await logAction(req.user._id, 'user_edited', 'user', user._id, user.name, `User profile updated`, req.body, req.ip);

    return successResponse(res, 200, 'User updated', { user });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// ─── Update User Status ────────────────────────────────────
exports.updateUserStatus = asyncHandler(async (req, res) => {
  try {
    const { status, reason } = req.body;

    if (!['active', 'suspended', 'banned'].includes(status)) {
      return errorResponse(res, 400, 'Invalid status');
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { accountStatus: status },
      { new: true }
    );

    if (!user) return errorResponse(res, 404, 'User not found');

    const actionMap = { active: 'user_activated', suspended: 'user_suspended', banned: 'user_banned' };
    await logAction(req.user._id, actionMap[status], 'user', user._id, user.name, reason || `Account ${status}`, { status, reason }, req.ip);

    await NotificationService.send(
      user._id,
      'account_status',
      `Account ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      reason || `Your account has been ${status}.`,
      { status },
      true
    );

    return successResponse(res, 200, `User account ${status}`, { user });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// ─── Delete User ────────────────────────────────────────────
exports.deleteUser = asyncHandler(async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return errorResponse(res, 404, 'User not found');

    const userName = user.name;
    const userEmail = user.email;
    await User.findByIdAndDelete(req.params.id);

    await logAction(req.user._id, 'user_deleted', 'user', req.params.id, userName, `Deleted user ${userEmail}`, { email: userEmail }, req.ip);

    return successResponse(res, 200, 'User deleted successfully');
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// ─── Get User by ID ─────────────────────────────────────────
exports.getUserById = asyncHandler(async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return errorResponse(res, 404, 'User not found');
    return successResponse(res, 200, 'User details', { user });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// ─── Get Hospitals for Approval ─────────────────────────────
exports.getHospitals = asyncHandler(async (req, res) => {
  try {
    const { status = 'pending', search, page = 1, limit = 10 } = req.query;
    const query = { role: 'hospital' };
    if (status !== 'all') query.verificationStatus = status;
    if (search) {
      query.$or = [
        { hospitalName: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } },
        { licenseNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [hospitals, total] = await Promise.all([
      User.find(query)
        .select('name email phone hospitalName licenseNumber verificationStatus documents location createdAt accountStatus')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      User.countDocuments(query),
    ]);

    return successResponse(res, 200, 'Hospitals', { hospitals, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// ─── Approve / Reject Hospital ──────────────────────────────
exports.updateHospitalVerification = asyncHandler(async (req, res) => {
  try {
    const { status, reason } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return errorResponse(res, 400, 'Status must be approved or rejected');
    }

    const hospital = await User.findById(req.params.id);
    if (!hospital || hospital.role !== 'hospital') {
      return errorResponse(res, 404, 'Hospital not found');
    }

    hospital.verificationStatus = status;
    if (hospital.documents.length > 0) {
      hospital.documents.forEach(doc => { doc.status = status; });
    }
    await hospital.save();

    const action = status === 'approved' ? 'hospital_approved' : 'hospital_rejected';
    await logAction(req.user._id, action, 'hospital', hospital._id, hospital.hospitalName || hospital.name, reason || `Hospital ${status}`, { status }, req.ip);

    await NotificationService.send(
      hospital._id,
      'verification_update',
      status === 'approved' ? 'Hospital Approved!' : 'Hospital Verification Rejected',
      status === 'approved'
        ? 'Your hospital has been verified. You now have full access.'
        : `Your hospital verification was rejected. ${reason || 'Please resubmit your documents.'}`,
      { status, reason },
      true
    );

    return successResponse(res, 200, `Hospital ${status}`, { hospital });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// ─── Get All Blood Requests (admin monitor) ─────────────────
exports.getAllRequests = asyncHandler(async (req, res) => {
  try {
    const {
      status,
      urgency,
      bloodGroup,
      search,
      startDate,
      endDate,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 10,
    } = req.query;

    const query = {};
    if (status) query.status = status;
    if (urgency) query.urgency = urgency;
    if (bloodGroup) query.bloodGroup = bloodGroup;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [requests, total] = await Promise.all([
      BloodRequest.find(query)
        .populate('requester', 'name email phone')
        .populate('acceptedDonor', 'name email phone bloodGroup')
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit)),
      BloodRequest.countDocuments(query),
    ]);

    return successResponse(res, 200, 'All requests', {
      requests,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
    });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// ─── Admin Activity Logs ────────────────────────────────────
exports.getActivityLogs = asyncHandler(async (req, res) => {
  try {
    const { action, page = 1, limit = 20 } = req.query;
    const query = {};
    if (action) query.action = action;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [logs, total] = await Promise.all([
      AdminLog.find(query)
        .populate('admin', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      AdminLog.countDocuments(query),
    ]);

    return successResponse(res, 200, 'Activity logs', {
      logs,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
    });
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});
