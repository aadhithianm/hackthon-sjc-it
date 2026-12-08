const mongoose = require('mongoose');

const bloodRequestSchema = new mongoose.Schema(
  {
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Requester is required'],
    },
    bloodGroup: {
      type: String,
      required: [true, 'Blood group is required'],
      enum: {
        values: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
        message: 'Invalid blood group',
      },
    },
    unitsNeeded: {
      type: Number,
      required: [true, 'Units needed is required'],
      min: [1, 'At least 1 unit required'],
      max: [10, 'Maximum 10 units'],
    },
    urgency: {
      type: String,
      required: [true, 'Urgency level is required'],
      enum: {
        values: ['normal', 'urgent', 'critical'],
        message: 'Urgency must be normal, urgent, or critical',
      },
    },
    compatibilityMode: {
      type: String,
      enum: ['exact', 'priority', 'compatible'],
      default: 'priority',
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: [true, 'Location coordinates are required'],
      },
      address: {
        type: String,
        default: '',
      },
    },
    searchRadius: {
      type: Number,
      default: 10, // km
      min: 1,
      max: 50,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'in_progress', 'completed', 'expired', 'cancelled'],
      default: 'pending',
    },
    // Accepted donor
    acceptedDonor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    // Donors who were notified
    notifiedDonors: [
      {
        donor: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        notifiedAt: {
          type: Date,
          default: Date.now,
        },
        response: {
          type: String,
          enum: ['pending', 'accepted', 'declined'],
          default: 'pending',
        },
      },
    ],
    // Broadcast tracking
    broadcastCount: {
      type: Number,
      default: 0,
    },
    lastBroadcastAt: {
      type: Date,
      default: null,
    },
    // Notes
    notes: {
      type: String,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
    // Hospital reference
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    hospitalName: {
      type: String,
      default: '',
    },
    // Expiry
    expiresAt: {
      type: Date,
      required: true,
    },
    // Completion details
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
bloodRequestSchema.index({ location: '2dsphere' });
bloodRequestSchema.index({ bloodGroup: 1 });
bloodRequestSchema.index({ status: 1 });
bloodRequestSchema.index({ urgency: 1 });
bloodRequestSchema.index({ requester: 1 });
bloodRequestSchema.index({ acceptedDonor: 1 });
bloodRequestSchema.index({ expiresAt: 1 });

module.exports = mongoose.model('BloodRequest', bloodRequestSchema);
