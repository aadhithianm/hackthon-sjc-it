const { z } = require('zod');

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const createRequestSchema = z.object({
  bloodGroup: z.enum(BLOOD_GROUPS, {
    errorMap: () => ({ message: 'Invalid blood group' }),
  }),
  unitsNeeded: z.number().int().min(1, 'At least 1 unit required').max(10, 'Maximum 10 units'),
  urgency: z.enum(['normal', 'urgent', 'critical'], {
    errorMap: () => ({ message: 'Urgency must be normal, urgent, or critical' }),
  }),
  compatibilityMode: z.enum(['exact', 'priority', 'compatible']).default('priority'),
  location: z.object({
    coordinates: z.array(z.number()).length(2, 'Location must have lat and lng'),
    address: z.string().optional(),
  }),
  searchRadius: z.number().min(1).max(50).default(10),
  notes: z.string().max(500, 'Notes cannot exceed 500 characters').optional(),
  hospitalName: z.string().optional(),
  hospital: z.string().optional(),
});

const updateRequestStatusSchema = z.object({
  status: z.enum(['accepted', 'in_progress', 'completed', 'cancelled', 'expired']),
});

module.exports = {
  createRequestSchema,
  updateRequestStatusSchema,
};
