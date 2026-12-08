const User = require('../models/User');

class LocationService {
  /**
   * Update user's location
   */
  static async updateLocation(userId, coordinates, address = '') {
    const user = await User.findByIdAndUpdate(
      userId,
      {
        location: {
          type: 'Point',
          coordinates,
          address,
          lastUpdated: new Date(),
        },
      },
      { new: true }
    );

    return user.location;
  }

  /**
   * Find nearby users
   */
  static async findNearby(coordinates, maxDistanceKm = 10, filters = {}) {
    const query = {
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates,
          },
          $maxDistance: maxDistanceKm * 1000,
        },
      },
      ...filters,
    };

    return User.find(query);
  }
}

module.exports = LocationService;
