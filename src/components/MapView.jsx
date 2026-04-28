import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, CircleMarker, Marker, Popup, useMap, Tooltip } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { AlertTriangle, User, MapPin } from 'lucide-react';

// Fix default marker icon issue with webpack/vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Custom volunteer icon
const volunteerIcon = new L.DivIcon({
  className: 'custom-volunteer-marker',
  html: `<div style="
    width: 32px; height: 32px; 
    background: linear-gradient(135deg, #3b82f6, #8b5cf6); 
    border-radius: 50%; 
    display: flex; align-items: center; justify-content: center;
    border: 3px solid rgba(255,255,255,0.9);
    box-shadow: 0 2px 12px rgba(59,130,246,0.5);
  ">
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  </div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

// Map center updater component
function MapUpdater({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, map.getZoom(), { duration: 1.2 });
    }
  }, [center, map]);
  return null;
}

// Priority color mapping
const priorityConfig = {
  high: { fill: '#ef4444', opacity: 0.9, radius: 14, stroke: '#fca5a5', pulse: true },
  med: { fill: '#f59e0b', opacity: 0.8, radius: 11, stroke: '#fcd34d', pulse: false },
  low: { fill: '#10b981', opacity: 0.7, radius: 9, stroke: '#6ee7b7', pulse: false },
};

export default function MapView({ tasks, volunteers, center, selectedTask, onTaskSelect }) {
  return (
    <MapContainer
      center={center}
      zoom={12}
      className="h-full w-full"
      zoomControl={true}
      attributionControl={false}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; OpenStreetMap contributors'
      />
      <MapUpdater center={center} />

      {/* Task Markers */}
      {tasks
        .filter(task => task.lat && task.lng && task.status !== 'done')
        .map((task) => {
          const config = priorityConfig[task.priority] || priorityConfig.low;
          const isSelected = selectedTask?.id === task.id;

          return (
            <CircleMarker
              key={task.id}
              center={[task.lat, task.lng]}
              radius={isSelected ? config.radius + 4 : config.radius}
              pathOptions={{
                fillColor: config.fill,
                fillOpacity: config.opacity,
                color: isSelected ? '#ffffff' : config.stroke,
                weight: isSelected ? 3 : 1.5,
                opacity: 1,
              }}
              className={config.pulse ? 'pulse-marker' : ''}
              eventHandlers={{
                click: () => onTaskSelect(task),
              }}
            >
              <Tooltip
                direction="top"
                offset={[0, -10]}
                className="custom-tooltip"
                permanent={false}
              >
                <div style={{
                  background: '#1a1f35',
                  color: '#f1f5f9',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid rgba(148,163,184,0.1)',
                  fontSize: '12px',
                  minWidth: '120px',
                }}>
                  <div style={{ fontWeight: 700, marginBottom: '2px' }}>{task.title}</div>
                  <div style={{ color: '#94a3b8', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {task.priority} priority • {task.status}
                  </div>
                </div>
              </Tooltip>
              <Popup>
                <div style={{ minWidth: '200px' }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '8px',
                  }}>
                    <div style={{
                      width: '8px', height: '8px',
                      borderRadius: '50%',
                      background: config.fill,
                      boxShadow: `0 0 8px ${config.fill}`,
                    }} />
                    <span style={{
                      fontWeight: 700,
                      fontSize: '14px',
                      color: '#f1f5f9',
                    }}>
                      {task.title}
                    </span>
                  </div>
                  <p style={{
                    color: '#94a3b8',
                    fontSize: '12px',
                    marginBottom: '8px',
                    lineHeight: '1.5',
                  }}>
                    {task.desc}
                  </p>
                  <div style={{
                    display: 'flex',
                    gap: '4px',
                    flexWrap: 'wrap',
                    marginBottom: '8px',
                  }}>
                    {(task.skills_req || []).map((skill) => (
                      <span
                        key={skill}
                        style={{
                          fontSize: '10px',
                          padding: '2px 8px',
                          borderRadius: '6px',
                          background: 'rgba(59,130,246,0.15)',
                          color: '#93c5fd',
                          border: '1px solid rgba(59,130,246,0.2)',
                        }}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}>
                    <span style={{
                      fontSize: '10px',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      background: task.status === 'open'
                        ? 'rgba(245,158,11,0.15)'
                        : 'rgba(59,130,246,0.15)',
                      color: task.status === 'open' ? '#fcd34d' : '#93c5fd',
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>
                      {task.status}
                    </span>
                    <span style={{
                      fontSize: '10px',
                      color: '#64748b',
                    }}>
                      {task.lat?.toFixed(3)}, {task.lng?.toFixed(3)}
                    </span>
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}

      {/* Volunteer Markers */}
      {volunteers
        .filter(vol => vol.lat && vol.lng && vol.is_available)
        .map((vol) => (
          <Marker
            key={vol.id}
            position={[vol.lat, vol.lng]}
            icon={volunteerIcon}
          >
            <Tooltip direction="top" offset={[0, -20]}>
              <div style={{
                background: '#1a1f35',
                color: '#f1f5f9',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid rgba(148,163,184,0.1)',
                fontSize: '12px',
              }}>
                <div style={{ fontWeight: 700 }}>{vol.name}</div>
                <div style={{ color: '#94a3b8', fontSize: '10px' }}>
                  {(vol.skills || []).join(', ')}
                </div>
              </div>
            </Tooltip>
            <Popup>
              <div style={{ minWidth: '180px' }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '8px',
                }}>
                  <div style={{
                    width: '28px', height: '28px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <span style={{ color: 'white', fontSize: '12px', fontWeight: 700 }}>
                      {vol.name?.[0]?.toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, color: '#f1f5f9', fontSize: '14px' }}>
                      {vol.name}
                    </div>
                    <div style={{
                      fontSize: '10px',
                      color: '#10b981',
                      fontWeight: 600,
                    }}>
                      ● Available
                    </div>
                  </div>
                </div>
                <div style={{
                  display: 'flex', gap: '4px', flexWrap: 'wrap',
                }}>
                  {(vol.skills || []).map((skill) => (
                    <span
                      key={skill}
                      style={{
                        fontSize: '10px',
                        padding: '2px 8px',
                        borderRadius: '6px',
                        background: 'rgba(139,92,246,0.15)',
                        color: '#c4b5fd',
                        border: '1px solid rgba(139,92,246,0.2)',
                      }}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
    </MapContainer>
  );
}
