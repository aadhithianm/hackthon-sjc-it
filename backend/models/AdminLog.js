const mongoose = require('mongoose');

const adminLogSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      required: true,
      enum: [
        'user_created',
        'user_edited',
        'user_suspended',
        'user_banned',
        'user_activated',
        'user_deleted',
        'hospital_approved',
        'hospital_rejected',
        'verification_approved',
        'verification_rejected',
        'request_cancelled',
        'settings_updated',
        'report_generated',
      ],
    },
    targetType: {
      type: String,
      enum: ['user', 'hospital', 'request', 'report', 'settings'],
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    targetName: String,
    details: String,
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    ipAddress: String,
  },
  { timestamps: true }
);

adminLogSchema.index({ admin: 1 });
adminLogSchema.index({ action: 1 });
adminLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AdminLog', adminLogSchema);
