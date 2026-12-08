import { isSupabaseConfigured, supabase } from './supabase';

export const TRICHY_CENTER = Object.freeze({ lat: 10.79, lng: 78.70 });

export const MAX_LANDING_NODES = 60;

export function roundCoord(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return Math.round(num * 100) / 100;
}

/**
 * Fallback Tiruchirappalli network nodes (~20 nodes around 10.79, 78.70)
 * matching the exact sanitized shape of public_landing_nodes.
 * Used only when Supabase is offline/unconfigured or returns zero rows.
 */
export const FALLBACK_LANDING_NODES = [
  // Hospitals across Tiruchirappalli (6)
  { kind: 'hospital', lat: 10.82, lng: 78.69, blood_group: null, is_available: true },
  { kind: 'hospital', lat: 10.82, lng: 78.68, blood_group: null, is_available: true },
  { kind: 'hospital', lat: 10.86, lng: 78.69, blood_group: null, is_available: true },
  { kind: 'hospital', lat: 10.80, lng: 78.69, blood_group: null, is_available: true },
  { kind: 'hospital', lat: 10.79, lng: 78.69, blood_group: null, is_available: true },
  { kind: 'hospital', lat: 10.79, lng: 78.71, blood_group: null, is_available: true },

  // Donors across Tiruchirappalli (14; 12 available, 2 paused)
  { kind: 'donor', lat: 10.83, lng: 78.68, blood_group: 'O+', is_available: true },
  { kind: 'donor', lat: 10.81, lng: 78.69, blood_group: 'O-', is_available: true },
  { kind: 'donor', lat: 10.80, lng: 78.68, blood_group: 'A+', is_available: true },
  { kind: 'donor', lat: 10.82, lng: 78.67, blood_group: 'B+', is_available: true },
  { kind: 'donor', lat: 10.79, lng: 78.71, blood_group: 'AB+', is_available: true },
  { kind: 'donor', lat: 10.80, lng: 78.73, blood_group: 'A-', is_available: true },
  { kind: 'donor', lat: 10.78, lng: 78.77, blood_group: 'B-', is_available: true },
  { kind: 'donor', lat: 10.85, lng: 78.70, blood_group: 'O+', is_available: true },
  { kind: 'donor', lat: 10.84, lng: 78.67, blood_group: 'A+', is_available: true },
  { kind: 'donor', lat: 10.77, lng: 78.68, blood_group: 'B+', is_available: true },
  { kind: 'donor', lat: 10.76, lng: 78.70, blood_group: 'O-', is_available: true },
  { kind: 'donor', lat: 10.81, lng: 78.72, blood_group: 'AB-', is_available: true },
  { kind: 'donor', lat: 10.83, lng: 78.70, blood_group: 'O+', is_available: false },
  { kind: 'donor', lat: 10.78, lng: 78.69, blood_group: 'A+', is_available: false },
];

/**
 * Normalizes and strips any unexpected fields (ids, names, phones, addresses)
 * and rounds coordinates to 2 decimal places (~1 km).
 */
export function sanitizeLandingNodes(rows) {
  if (!Array.isArray(rows)) return [];
  const clean = [];

  for (const row of rows) {
    if (!row || (row.kind !== 'hospital' && row.kind !== 'donor')) continue;
    const lat = roundCoord(row.lat);
    const lng = roundCoord(row.lng);
    if (lat === null || lng === null) continue;

    clean.push({
      kind: row.kind,
      lat,
      lng,
      blood_group: row.kind === 'donor' && typeof row.blood_group === 'string' ? row.blood_group : null,
      is_available: row.kind === 'hospital' ? true : row.is_available !== false,
    });

    if (clean.length >= MAX_LANDING_NODES) break;
  }

  return clean;
}

export async function fetchLandingNodes(clientOverride) {
  const client = clientOverride !== undefined ? clientOverride : isSupabaseConfigured ? supabase : null;
  if (!client) {
    return sanitizeLandingNodes(FALLBACK_LANDING_NODES);
  }

  try {
    const { data, error } = await client
      .from('public_landing_nodes')
      .select('kind, lat, lng, blood_group, is_available')
      .limit(MAX_LANDING_NODES);

    if (error || !Array.isArray(data) || data.length === 0) {
      return sanitizeLandingNodes(FALLBACK_LANDING_NODES);
    }

    const sanitized = sanitizeLandingNodes(data);
    return sanitized.length > 0 ? sanitized : sanitizeLandingNodes(FALLBACK_LANDING_NODES);
  } catch {
    return sanitizeLandingNodes(FALLBACK_LANDING_NODES);
  }
}
