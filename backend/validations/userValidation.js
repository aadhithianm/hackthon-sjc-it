const { z } = require('zod');

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().regex(/^\d{10}$/, 'Phone must be exactly 10 digits').optional(),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  location: z.object({
    coordinates: z.array(z.number()).length(2).optional(),
    address: z.string().optional(),
  }).optional(),
  hospitalName: z.string().min(2).max(200).optional(),
  isAvailable: z.boolean().optional(),
});

const updateVerificationSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  status: z.enum(['approved', 'rejected'], {
    errorMap: () => ({ message: 'Status must be approved or rejected' }),
  }),
  reason: z.string().optional(),
});

const feedbackSchema = z.object({
  donationId: z.string().min(1, 'Donation ID is required'),
  rating: z.enum(['positive', 'negative']),
  comment: z.string().max(500).optional(),
});

module.exports = {
  updateProfileSchema,
  updateVerificationSchema,
  feedbackSchema,
};
