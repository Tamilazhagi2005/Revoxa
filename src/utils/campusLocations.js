// src/utils/campusLocations.js
// Predefined Sona College Campus Locations & Navigation Utilities

export const PREDEFINED_CAMPUS_LOCATIONS = [
  { name: 'Main Gate', lat: 11.6745, lng: 78.1408, desc: 'Sona College Main Entrance Security' },
  { name: 'Central Library', lat: 11.6748, lng: 78.1412, desc: 'Library Entrance Porch' },
  { name: 'Cafeteria', lat: 11.6742, lng: 78.1415, desc: 'Main Student Canteen Area' },
  { name: 'Auditorium', lat: 11.6750, lng: 78.1405, desc: 'PG Auditorium Front Steps' },
  { name: 'Block A (CSE/IT)', lat: 11.6747, lng: 78.1410, desc: 'CSE & IT Academic Block' },
  { name: 'Block B (ECE/EEE)', lat: 11.6749, lng: 78.1414, desc: 'ECE & EEE Academic Block' },
  { name: 'Hostel Entrance', lat: 11.6740, lng: 78.1420, desc: 'Boys & Girls Hostel Main Gate' },
  { name: 'Parking Area', lat: 11.6743, lng: 78.1402, desc: 'Two-Wheeler Student Parking' },
  { name: 'Sports Complex', lat: 11.6738, lng: 78.1418, desc: 'Ground & Indoor Stadium' },
];

/**
 * Calculate Haversine distance between two GPS coordinates in meters
 */
export const calculateDistanceMeters = (lat1, lon1, lat2, lon2) => {
  if (!lat1 || !lon1 || !lat2 || !lon2) return 0;
  const R = 6371e3; // Earth radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
};

/**
 * Format distance in meters or kilometers
 */
export const formatDistance = (meters) => {
  if (!meters || meters <= 0) return 'Nearby';
  if (meters < 1000) return `${meters}m`;
  return `${(meters / 1000).toFixed(1)}km`;
};

/**
 * Estimate walking time in minutes (assumes ~80 meters per minute)
 */
export const estimateWalkingTime = (meters) => {
  if (!meters || meters <= 0) return '~1 min walk';
  const mins = Math.max(1, Math.ceil(meters / 80));
  return `~${mins} min${mins > 1 ? 's' : ''} walk`;
};

/**
 * Generate Google Maps turn-by-turn navigation URL
 */
export const getGoogleMapsNavUrl = (lat, lng, label = 'Campus Pickup Location') => {
  if (!lat || !lng) return 'https://maps.google.com';
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&destination_place_id=${encodeURIComponent(label)}`;
};
