const mongoose = require('mongoose');

const donationSchema = new mongoose.Schema(
  {
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    bloodRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodRequest',
      required: true,
    },
    bloodGroup: {
      type: String,
      required: true,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    },
    status: {
      type: String,
      enum: ['scheduled', 'in_progress', 'completed', 'cancelled'],
      default: 'scheduled',
    },
    // Location tracking during active donation
    donorLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        default: [0, 0],
      },
    },
    completedAt: {
      type: Date,
      default: null,
    },
    // Feedback
    donorFeedback: {
      rating: {
        type: String,
        enum: ['positive', 'negative'],
      },
      comment: {
        type: String,
        maxlength: 500,
      },
      givenAt: Date,
    },
    requesterFeedback: {
      rating: {
        type: String,
        enum: ['positive', 'negative'],
      },
      comment: {
        type: String,
        maxlength: 500,
      },
      givenAt: Date,
    },
  },
  {
    timestamps: true,
  }
);

donationSchema.index({ donor: 1 });
donationSchema.index({ requester: 1 });
donationSchema.index({ bloodRequest: 1 });
donationSchema.index({ status: 1 });

module.exports = mongoose.model('Donation', donationSchema);
