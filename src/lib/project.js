import { TRICHY_CENTER } from './landingNodes';
import { TRICHY_LOCALITIES, getCompatibilityRank, haversineKm } from '../utils/trichyLocations';

/**
 * Projects lat/lng coordinates around a Tiruchirappalli center using
 * equirectangular projection:
 *   x = (lng - lng0) * cos(lat0)
 *   y = lat - lat0
 * scaled uniformly to fit (width, height) with `padding` (default 8%).
 */
export function createEquirectangularProjector(
  nodes,
  width,
  height,
  { padding = 0.08, center = TRICHY_CENTER } = {}
) {
  const safeW = Math.max(1, Number(width) || 960);
  const safeH = Math.max(1, Number(height) || 320);
  const cosLat0 = Math.cos((center.lat * Math.PI) / 180);

  const rawPoints = (Array.isArray(nodes) ? nodes : [])
    .filter((n) => n && Number.isFinite(Number(n.lat)) && Number.isFinite(Number(n.lng)))
    .map((n) => ({
      node: n,
      rx: (Number(n.lng) - center.lng) * cosLat0,
      ry: Number(n.lat) - center.lat,
    }));

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const pt of rawPoints) {
    if (pt.rx < minX) minX = pt.rx;
    if (pt.rx > maxX) maxX = pt.rx;
    if (pt.ry < minY) minY = pt.ry;
    if (pt.ry > maxY) maxY = pt.ry;
  }

  if (!Number.isFinite(minX)) {
    minX = -0.02;
    maxX = 0.02;
    minY = -0.02;
    maxY = 0.02;
  }

  const spanX = Math.max(maxX - minX, 0.02);
  const spanY = Math.max(maxY - minY, 0.02);
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;

  const usableW = safeW * (1 - 2 * padding);
  const usableH = safeH * (1 - 2 * padding);
  const scale = Math.min(usableW / spanX, usableH / spanY);

  function project(lat, lng, { flipY = true } = {}) {
    const rx = (Number(lng) - center.lng) * cosLat0;
    const ry = Number(lat) - center.lat;
    const dx = (rx - midX) * scale;
    const dy = (ry - midY) * scale;

    if (flipY) {
      return {
        x: safeW / 2 + dx,
        y: safeH / 2 - dy,
      };
    }
    return { x: dx, y: dy };
  }

  return {
    width: safeW,
    height: safeH,
    center,
    scale,
    project,
    points: rawPoints.map((pt) => ({
      ...pt.node,
      ...project(pt.node.lat, pt.node.lng, { flipY: true }),
    })),
  };
}

/**
 * Resolves a request's rounded (lat, lng) origin using explicit coordinates
 * when available, or matching locality/hospital against Tiruchirappalli landmarks.
 */
export function resolveRequestOrigin(req, nodes = []) {
  if (req && Number.isFinite(Number(req.lat)) && Number.isFinite(Number(req.lng))) {
    return {
      lat: Math.round(Number(req.lat) * 100) / 100,
      lng: Math.round(Number(req.lng) * 100) / 100,
    };
  }

  const localityText = String(req?.locality || '').toLowerCase();
  const hospitalText = String(req?.hospital_name || '').toLowerCase();
  const matchedLocality = TRICHY_LOCALITIES.find((loc) => {
    const firstToken = loc.name.split(',')[0].toLowerCase();
    const hospitalToken = loc.hospital.toLowerCase();
    return (
      (localityText && (localityText.includes(firstToken) || loc.name.toLowerCase() === localityText)) ||
      (hospitalText && (hospitalText.includes(hospitalToken) || hospitalToken.includes(hospitalText)))
    );
  });

  if (matchedLocality) {
    return {
      lat: Math.round(matchedLocality.lat * 100) / 100,
      lng: Math.round(matchedLocality.lng * 100) / 100,
    };
  }

  const firstHospital = (nodes || []).find((n) => n.kind === 'hospital');
  if (firstHospital) {
    return { lat: firstHospital.lat, lng: firstHospital.lng };
  }

  return { lat: TRICHY_CENTER.lat, lng: TRICHY_CENTER.lng };
}

/**
 * Returns the nearest eligible donors (up to `maxLinks`) for a blood request,
 * sorted by distance ascending (tie-broken by compatibility rank).
 */
export function findNearestEligibleDonors(req, nodes, { maxLinks = 4 } = {}) {
  const origin = resolveRequestOrigin(req, nodes);
  const reqGroup = req?.blood_group || null;
  const mode = req?.compatibility_mode || 'priority';

  const candidates = [];
  (nodes || []).forEach((node, index) => {
    if (!node || node.kind !== 'donor' || node.is_available === false) return;

    let rank = 1;
    if (reqGroup && node.blood_group) {
      rank = getCompatibilityRank(node.blood_group, reqGroup, mode);
      if (rank === 0) return;
    }

    const distanceKm = haversineKm(origin.lat, origin.lng, node.lat, node.lng);
    candidates.push({ index, node, rank, distanceKm });
  });

  candidates.sort((a, b) => a.distanceKm - b.distanceKm || a.rank - b.rank);
  return {
    origin,
    matches: candidates.slice(0, maxLinks),
  };
}
