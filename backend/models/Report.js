const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['donation_report', 'request_report', 'user_report', 'hospital_report'],
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    filters: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    format: {
      type: String,
      enum: ['pdf', 'excel'],
      default: 'pdf',
    },
    fileUrl: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

reportSchema.index({ generatedBy: 1 });
reportSchema.index({ type: 1 });

module.exports = mongoose.model('Report', reportSchema);
