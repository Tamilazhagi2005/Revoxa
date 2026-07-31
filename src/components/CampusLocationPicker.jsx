// src/components/CampusLocationPicker.jsx
import React, { useState } from 'react';
import { PREDEFINED_CAMPUS_LOCATIONS } from '../utils/campusLocations';
import { MapPin, Navigation, Compass, Check, Plus } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

// Fix default marker icon issue in Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Component to handle map clicks and move pin
const LocationMarker = ({ position, setPosition, onSelectCoords }) => {
  useMapEvents({
    click(e) {
      const newPos = { lat: e.latlng.lat, lng: e.latlng.lng };
      setPosition(newPos);
      onSelectCoords(newPos.lat, newPos.lng);
    },
  });

  return position ? <Marker position={[position.lat, position.lng]} /> : null;
};

const CampusLocationPicker = ({
  selectedLocationName,
  selectedLat,
  selectedLng,
  onLocationChange,
}) => {
  const [position, setPosition] = useState({
    lat: selectedLat || 11.6745,
    lng: selectedLng || 78.1408,
  });

  const [customName, setCustomName] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);

  const handleSelectPredefined = (loc) => {
    setPosition({ lat: loc.lat, lng: loc.lng });
    onLocationChange({
      name: loc.name,
      lat: loc.lat,
      lng: loc.lng,
      desc: loc.desc,
    });
  };

  const handleMapCoordSelect = (lat, lng) => {
    const matched = PREDEFINED_CAMPUS_LOCATIONS.find(
      (l) => Math.abs(l.lat - lat) < 0.0005 && Math.abs(l.lng - lng) < 0.0005
    );

    const name = matched ? matched.name : `Custom Spot (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    onLocationChange({
      name,
      lat: Number(lat.toFixed(5)),
      lng: Number(lng.toFixed(5)),
      desc: matched ? matched.desc : 'Custom Campus Meeting Location',
    });
  };

  const handleAddCustomLocation = () => {
    if (!customName.trim()) return;
    const name = customName.trim();
    onLocationChange({
      name,
      lat: Number(position.lat.toFixed(5)),
      lng: Number(position.lng.toFixed(5)),
      desc: 'Custom Saved Campus Location',
    });
    setCustomName('');
    setShowCustomInput(false);
  };

  return (
    <div className="glass-card" style={{ padding: '16px', backgroundColor: 'var(--surface-color)', border: '1.5px solid var(--border-color)' }}>
      <label style={{ fontSize: '0.88rem', fontWeight: '700', color: 'var(--text-main)', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
        <MapPin size={18} color="var(--primary-color)" /> Smart Campus Meetup Location
      </label>

      {/* Predefined Location Chips */}
      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '10px', marginBottom: '12px' }}>
        {PREDEFINED_CAMPUS_LOCATIONS.map((loc) => {
          const isSelected = selectedLocationName === loc.name;
          return (
            <button
              key={loc.name}
              type="button"
              onClick={() => handleSelectPredefined(loc)}
              style={{
                padding: '6px 12px',
                borderRadius: '20px',
                fontSize: '0.78rem',
                fontWeight: '700',
                whiteSpace: 'nowrap',
                border: isSelected ? 'none' : '1px solid var(--border-color)',
                backgroundColor: isSelected ? 'var(--primary-color)' : 'var(--surface-color)',
                color: isSelected ? 'white' : 'var(--text-main)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              {isSelected && <Check size={12} />} {loc.name}
            </button>
          );
        })}
      </div>

      {/* Interactive Leaflet OpenStreetMap */}
      <div style={{ height: '180px', borderRadius: 'var(--radius-md)', overflow: 'hidden', marginBottom: '10px', position: 'relative' }}>
        <MapContainer
          center={[position.lat, position.lng]}
          zoom={17}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <LocationMarker
            position={position}
            setPosition={setPosition}
            onSelectCoords={handleMapCoordSelect}
          />
        </MapContainer>
      </div>

      {/* Coordinates & Custom Location Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: '600' }}>
          <Compass size={14} color="var(--primary-color)" /> Lat: {position.lat.toFixed(4)}, Lng: {position.lng.toFixed(4)}
        </span>

        {!showCustomInput ? (
          <button
            type="button"
            onClick={() => setShowCustomInput(true)}
            style={{ background: 'none', border: 'none', color: 'var(--primary-color)', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '2px' }}
          >
            <Plus size={14} /> Add Custom Spot
          </button>
        ) : (
          <div style={{ display: 'flex', gap: '6px', alignItems: 'center', width: '100%' }}>
            <input
              type="text"
              placeholder="Custom Spot Name (e.g. Near Canteen Tree)"
              className="input-field"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              style={{ padding: '6px', fontSize: '0.8rem', flex: 1 }}
            />
            <button
              type="button"
              className="btn-primary"
              onClick={handleAddCustomLocation}
              style={{ padding: '6px 10px', fontSize: '0.78rem', width: 'auto' }}
            >
              Save Spot
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CampusLocationPicker;
