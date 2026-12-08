/**
 * Calculate distance between two points using Haversine formula
 * @param {number[]} coords1 [lng, lat]
 * @param {number[]} coords2 [lng, lat]
 * @returns {number} distance in kilometers
 */
const calculateDistance = (coords1, coords2) => {
  const [lon1, lat1] = coords1;
  const [lon2, lat2] = coords2;

  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const toRad = (deg) => deg * (Math.PI / 180);

/**
 * Convert km to meters for MongoDB geospatial queries
 */
const kmToMeters = (km) => km * 1000;

module.exports = {
  calculateDistance,
  kmToMeters,
};
