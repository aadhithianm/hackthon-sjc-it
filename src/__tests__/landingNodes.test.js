import { describe, it, expect, vi } from 'vitest';
import {
  FALLBACK_LANDING_NODES,
  MAX_LANDING_NODES,
  fetchLandingNodes,
  roundCoord,
  sanitizeLandingNodes,
} from '../lib/landingNodes';

const ALLOWED_KEYS = ['kind', 'lat', 'lng', 'blood_group', 'is_available'].sort();

describe('landingNodes', () => {
  it('rounds coordinates to 2 decimals (~1 km)', () => {
    expect(roundCoord(10.8249)).toBe(10.82);
    expect(roundCoord(78.6869)).toBe(78.69);
    expect(roundCoord('10.795')).toBe(10.8);
    expect(roundCoord('invalid')).toBeNull();
  });

  it('strips ids, names, phones, and private fields while rounding coords', () => {
    const dirty = [
      {
        id: 'uuid-secret-1',
        full_name: 'Kavitha Sundaram',
        phone: '9443103001',
        email: 'donor@bloodbridge.in',
        kind: 'donor',
        lat: 10.8625,
        lng: 78.6932,
        blood_group: 'O+',
        is_available: true,
      },
      {
        id: 'uuid-secret-2',
        hospital_name: 'Kauvery Hospital Tennur',
        locality: 'Tennur',
        kind: 'hospital',
        lat: 10.8169,
        lng: 78.6889,
        blood_group: 'A+',
        is_available: false,
      },
    ];

    const out = sanitizeLandingNodes(dirty);
    expect(out).toHaveLength(2);
    expect(Object.keys(out[0]).sort()).toEqual(ALLOWED_KEYS);
    expect(Object.keys(out[1]).sort()).toEqual(ALLOWED_KEYS);
    expect(out[0]).toEqual({
      kind: 'donor',
      lat: 10.86,
      lng: 78.69,
      blood_group: 'O+',
      is_available: true,
    });
    expect(out[1]).toEqual({
      kind: 'hospital',
      lat: 10.82,
      lng: 78.69,
      blood_group: null,
      is_available: true,
    });
  });

  it('falls back to sanitized Tiruchirappalli seed when client is null or errors', async () => {
    const offlineNodes = await fetchLandingNodes(null);
    expect(offlineNodes).toHaveLength(FALLBACK_LANDING_NODES.length);
    for (const node of offlineNodes) {
      expect(Object.keys(node).sort()).toEqual(ALLOWED_KEYS);
      expect(Math.round(node.lat * 100) / 100).toBe(node.lat);
      expect(Math.round(node.lng * 100) / 100).toBe(node.lng);
    }

    const failingClient = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          limit: vi.fn().mockResolvedValue({ data: null, error: new Error('network error') }),
        })),
      })),
    };
    const errorNodes = await fetchLandingNodes(failingClient);
    expect(errorNodes).toHaveLength(FALLBACK_LANDING_NODES.length);
  });

  it('caps nodes at 60 rows from Supabase view', async () => {
    const rows = Array.from({ length: 75 }, (_, i) => ({
      id: `secret-${i}`,
      name: `Person ${i}`,
      kind: i % 5 === 0 ? 'hospital' : 'donor',
      lat: 10.78 + i * 0.001,
      lng: 78.68 + i * 0.001,
      blood_group: 'O+',
      is_available: true,
    }));

    const okClient = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          limit: vi.fn().mockResolvedValue({ data: rows, error: null }),
        })),
      })),
    };

    const result = await fetchLandingNodes(okClient);
    expect(result).toHaveLength(MAX_LANDING_NODES);
    expect(result[0].id).toBeUndefined();
    expect(result[0].name).toBeUndefined();
  });
});
