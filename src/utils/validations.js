import { z } from 'zod';

export const BLOOD_GROUP_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    email: z.string().trim().email('Invalid email address'),
    phone: z.string().trim().regex(/^\d{10}$/, 'Phone must be 10 digits'),
    role: z.enum(['requester', 'donor']),
    bloodGroup: z.enum(BLOOD_GROUP_OPTIONS).optional(),
    locality: z.string().trim().min(2, 'Select or enter a Tiruchirappalli locality').max(100),
    password: z
      .string()
      .min(8, 'Minimum 8 characters')
      .regex(/[A-Z]/, 'Must include an uppercase letter')
      .regex(/[a-z]/, 'Must include a lowercase letter')
      .regex(/[0-9]/, 'Must include a number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => data.role !== 'donor' || Boolean(data.bloodGroup), {
    message: 'Blood group is required for donors',
    path: ['bloodGroup'],
  });

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const createRequestSchema = z.object({
  bloodGroup: z.enum(BLOOD_GROUP_OPTIONS, {
    error: 'Select a blood group',
  }),
  unitsNeeded: z.number().int().min(1).max(10),
  urgency: z.enum(['normal', 'urgent', 'critical']),
  compatibilityMode: z.enum(['exact', 'priority', 'compatible']),
  locality: z.string().trim().min(2, 'Locality is required').max(100),
  hospitalName: z.string().trim().max(150).optional().default(''),
  searchRadiusKm: z.number().int().min(1).max(50).default(15),
  notes: z.string().trim().max(500).optional().default(''),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, 'Minimum 8 characters')
      .regex(/[A-Z]/, 'Must include an uppercase letter')
      .regex(/[a-z]/, 'Must include a lowercase letter')
      .regex(/[0-9]/, 'Must include a number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  phone: z.string().trim().regex(/^\d{10}$/, 'Phone must be 10 digits'),
  locality: z.string().trim().min(2, 'Select a locality').max(100),
  bloodGroup: z.enum(BLOOD_GROUP_OPTIONS).optional(),
});
