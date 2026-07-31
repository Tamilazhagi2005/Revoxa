// src/components/CampusMeetupMapCard.jsx
import React from 'react';
import {
  PREDEFINED_CAMPUS_LOCATIONS,
  calculateDistanceMeters,
  formatDistance,
  estimateWalkingTime,
  getGoogleMapsNavUrl,
} from '../utils/campusLocations';
import { MapPin, Navigation, Footprints, ExternalLink } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';

// Leaflet icon fix
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const CampusMeetupMapCard = ({ item }) => {
  if (!item) return null;

  const locationName = item.PickupLocation || 'Main Gate';
  const matchedLoc = PREDEFINED_CAMPUS_LOCATIONS.find(
    (l) => l.name.toLowerCase() === locationName.toLowerCase()
  );

  const lat = item.PickupLat || matchedLoc?.lat || 11.6745;
  const lng = item.PickupLng || matchedLoc?.lng || 78.1408;

  // Campus Reference Point (Main Gate) for distance calculation
  const distanceMeters = calculateDistanceMeters(11.6745, 78.1408, lat, lng);
  const distanceText = formatDistance(distanceMeters);
  const walkingTimeText = estimateWalkingTime(distanceMeters);

  const navUrl = getGoogleMapsNavUrl(lat, lng, `${locationName} - Sona College Campus`);

  return (
    <div
      className="glass-card"
      style={{
        padding: '18px',
        marginBottom: '20px',
        backgroundColor: 'var(--surface-color)',
        border: '1.5px solid var(--border-color)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--primary-dark)', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <MapPin size={20} color="var(--primary-color)" /> Smart Campus Meetup Location
        </h3>
        <a
          href={navUrl}
          target="_blank"
          rel="noreferrer"
          className="btn-secondary"
          style={{
            padding: '6px 12px',
            fontSize: '0.78rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            textDecoration: 'none',
            color: 'var(--primary-color)',
            width: 'auto',
          }}
        >
          <Navigation size={14} /> Open in Maps <ExternalLink size={12} />
        </a>
      </div>

      {/* Meetup Details Header */}
      <div style={{ marginBottom: '12px' }}>
        <strong style={{ fontSize: '1rem', color: 'var(--text-main)', display: 'block' }}>
          {locationName} {item.DepartmentPickup ? `(${item.DepartmentPickup})` : ''}
        </strong>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          {item.PickupDesc || matchedLoc?.desc || 'Official Campus Meetup Spot'}
        </span>
      </div>

      {/* Distance & Walking Time Badges */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '14px', flexWrap: 'wrap' }}>
        <span style={styles.badge}>
          <Footprints size={14} color="var(--primary-color)" /> {walkingTimeText}
        </span>
        <span style={styles.badge}>
          <Navigation size={14} color="var(--primary-dark)" /> {distanceText} from Main Entrance
        </span>
      </div>

      {/* Leaflet OpenStreetMap Container */}
      <div style={{ height: '180px', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
        <MapContainer
          center={[lat, lng]}
          zoom={17}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={[lat, lng]}>
            <Popup>
              <strong>{locationName}</strong>
              <br />
              {walkingTimeText} ({distanceText})
            </Popup>
          </Marker>
        </MapContainer>
      </div>
    </div>
  );
};

const styles = {
  badge: {
    backgroundColor: 'var(--light-green)',
    color: 'var(--primary-dark)',
    padding: '4px 10px',
    borderRadius: '12px',
    fontSize: '0.78rem',
    fontWeight: '700',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
  },
};

export default CampusMeetupMapCard;
