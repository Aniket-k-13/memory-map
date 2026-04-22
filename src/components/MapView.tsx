import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { type Memory } from '../lib/db';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in Leaflet + React
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl,
  iconRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

interface MapViewProps {
  memories: Memory[];
  onMarkerClick?: (memory: Memory) => void;
}

export default function MapView({ memories, onMarkerClick }: MapViewProps) {
  const memoriesWithLocation = memories.filter(m => m.location);
  const center: [number, number] = memoriesWithLocation.length > 0 
    ? [memoriesWithLocation[0].location!.lat, memoriesWithLocation[0].location!.lng]
    : [20, 0];

  return (
    <div className="w-full h-full rounded-2xl overflow-hidden grayscale invert brightness-90 contrast-90">
      <MapContainer center={center} zoom={3} className="w-full h-full bg-slate-900">
        <TileLayer
          attribution='&copy; OpenStreetMap'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        {memoriesWithLocation.map(m => (
          <Marker 
            key={m.id} 
            position={[m.location!.lat, m.location!.lng]}
            eventHandlers={{
              click: () => onMarkerClick?.(m)
            }}
          >
            <Popup className="bento-popup">
              <div className="p-2 min-w-[150px]">
                <h3 className="font-bold text-sm mb-1 text-slate-100">{m.title}</h3>
                <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{m.description}</p>
                <div className="text-[9px] text-slate-500 mt-3 font-mono border-t border-slate-700 pt-2 flex justify-between items-center">
                  {new Date(m.date).toLocaleDateString()}
                  <span className="text-sky-400 font-bold">CLICK FOR DETAILS</span>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
