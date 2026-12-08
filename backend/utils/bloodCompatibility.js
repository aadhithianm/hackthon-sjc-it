// Blood compatibility chart
// Key: recipient blood group
// Value: compatible donor blood groups (in priority order)
const COMPATIBILITY_MAP = {
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'A-': ['A-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'AB+': ['AB+', 'AB-', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-'],
  'AB-': ['AB-', 'A-', 'B-', 'O-'],
  'O+': ['O+', 'O-'],
  'O-': ['O-'],
};

/**
 * Get compatible donor blood groups for a recipient
 * @param {string} recipientBloodGroup
 * @param {string} mode - 'exact' | 'priority' | 'compatible'
 * @returns {string[]} array of compatible blood groups
 */
const getCompatibleGroups = (recipientBloodGroup, mode = 'priority') => {
  if (mode === 'exact') {
    return [recipientBloodGroup];
  }

  const compatibleGroups = COMPATIBILITY_MAP[recipientBloodGroup];
  if (!compatibleGroups) return [recipientBloodGroup];

  if (mode === 'compatible') {
    return compatibleGroups;
  }

  // 'priority' mode — exact first, then compatible
  return compatibleGroups;
};

/**
 * Check if a donor blood group is compatible with a recipient
 */
const isCompatible = (donorBloodGroup, recipientBloodGroup) => {
  const compatibleGroups = COMPATIBILITY_MAP[recipientBloodGroup];
  return compatibleGroups ? compatibleGroups.includes(donorBloodGroup) : false;
};

module.exports = {
  COMPATIBILITY_MAP,
  getCompatibleGroups,
  isCompatible,
};
