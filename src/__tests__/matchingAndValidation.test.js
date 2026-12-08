import { describe, it, expect } from 'vitest';
import {
  TRICHY_LOCALITIES,
  COOLDOWN_DAYS,
  getCompatibilityRank,
  haversineKm,
  getDonationEligibility,
} from '../utils/trichyLocations';
import {
  registerSchema,
  createRequestSchema,
  profileUpdateSchema,
} from '../utils/validations';

describe('Blood compatibility & distance matching helpers', () => {
  it('ranks exact matches as 1, compatible matches as 2, and incompatible as 0', () => {
    expect(getCompatibilityRank('O-', 'O-', 'priority')).toBe(1);
    expect(getCompatibilityRank('O-', 'AB+', 'priority')).toBe(2);
    expect(getCompatibilityRank('A+', 'O-', 'priority')).toBe(0);
    expect(getCompatibilityRank('O-', 'A+', 'exact')).toBe(0);
    expect(getCompatibilityRank(null, 'A+')).toBe(0);
  });

  it('computes realistic Haversine distance across Tiruchirappalli localities', () => {
    const thillai = TRICHY_LOCALITIES.find((loc) => loc.id === 'thillai_nagar');
    const srirangam = TRICHY_LOCALITIES.find((loc) => loc.id === 'srirangam');

    expect(haversineKm(thillai.lat, thillai.lng, thillai.lat, thillai.lng)).toBe(0);

    const dist = haversineKm(thillai.lat, thillai.lng, srirangam.lat, srirangam.lng);
    expect(dist).toBeGreaterThan(3.5);
    expect(dist).toBeLessThan(6.5);
    expect(haversineKm(srirangam.lat, srirangam.lng, thillai.lat, thillai.lng)).toBeCloseTo(
      dist,
      6
    );
  });

  it('enforces the 90-day donation cooldown boundary', () => {
    const now = new Date('2026-06-01T00:00:00Z');
    expect(COOLDOWN_DAYS).toBe(90);
    expect(getDonationEligibility(null, now)).toEqual({
      eligible: true,
      daysRemaining: 0,
      nextEligibleDate: null,
    });

    const day89Ago = new Date(now.getTime() - 89 * 24 * 60 * 60 * 1000).toISOString();
    const locked = getDonationEligibility(day89Ago, now);
    expect(locked.eligible).toBe(false);
    expect(locked.daysRemaining).toBe(1);

    const day90Ago = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString();
    expect(getDonationEligibility(day90Ago, now).eligible).toBe(true);
  });
});

describe('Zod validation schemas', () => {
  it('requires bloodGroup for donors but not requesters', () => {
    const donorMissingGroup = registerSchema.safeParse({
      fullName: 'Arjun Raj',
      email: 'arjun@example.com',
      phone: '9876543210',
      role: 'donor',
      locality: 'Thillai Nagar, Tiruchirappalli',
      password: 'Password1',
      confirmPassword: 'Password1',
    });
    expect(donorMissingGroup.success).toBe(false);

    const validRequester = registerSchema.safeParse({
      fullName: 'Meena S',
      email: 'meena@example.com',
      phone: '9876543210',
      role: 'requester',
      locality: 'Tennur, Tiruchirappalli',
      password: 'Password1',
      confirmPassword: 'Password1',
    });
    expect(validRequester.success).toBe(true);
  });

  it('rejects out-of-range blood request units and invalid profile phones', () => {
    const invalidRequest = createRequestSchema.safeParse({
      bloodGroup: 'O+',
      unitsNeeded: 11,
      urgency: 'critical',
      compatibilityMode: 'priority',
      locality: 'Puthur, Tiruchirappalli',
      searchRadiusKm: 15,
    });
    expect(invalidRequest.success).toBe(false);

    const invalidProfile = profileUpdateSchema.safeParse({
      fullName: 'Kavitha Sundaram',
      phone: '12345',
      locality: 'Srirangam, Tiruchirappalli',
    });
    expect(invalidProfile.success).toBe(false);
  });
});
