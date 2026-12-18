import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import GoogleMapView from './GoogleMapView';
import { Key, MapPin, Sparkles } from 'lucide-react';

// Fix Leaflet default marker icon URLs when bundled by Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom SVG Icons for Leaflet
const createAirportIcon = () => L.divIcon({
  className: 'custom-map-icon',
  html: `<div class="w-10 h-10 rounded-full bg-blue-600 border-2 border-white flex items-center justify-center text-white shadow-lg shadow-blue-500/50">
           <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
         </div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  popupAnchor: [0, -20]
});

const createCabIcon = () => L.divIcon({
  className: 'custom-map-icon',
  html: `<div class="w-10 h-10 rounded-full bg-amber-500 border-2 border-white flex items-center justify-center text-slate-950 font-bold shadow-lg shadow-amber-500/50 animate-bounce-subtle">
           🚕
         </div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  popupAnchor: [0, -20]
});

const createDropIcon = (index, isYou = false) => L.divIcon({
  className: 'custom-map-icon',
  html: `<div class="w-8 h-8 rounded-full ${isYou ? 'bg-emerald-500 ring-4 ring-emerald-400/40' : 'bg-indigo-600 ring-2 ring-white/50'} text-white font-bold flex items-center justify-center text-xs shadow-md">
           ${index}
         </div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -16]
});

function LeafletMap({ airport, cabLocation, stops, currentUserDrop, activeRoutePolyline, onOpenApiKeyModal, className }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const polylineRef = useRef(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [airport.lat, airport.lng],
        zoom: 12,
        zoomControl: true,
        attributionControl: false
      });

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        subdomains: 'abcd',
      }).addTo(map);

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    markersRef.current.forEach(m => map.removeLayer(m));
    markersRef.current = [];
    if (polylineRef.current) {
      map.removeLayer(polylineRef.current);
      polylineRef.current = null;
    }

    const boundsPoints = [];

    // Airport Marker
    const airportMarker = L.marker([airport.lat, airport.lng], { icon: createAirportIcon() })
      .bindPopup(`<div class="text-xs font-semibold p-1"><strong>${airport.name}</strong><br/>Pickup Zone / Terminal Pillar</div>`)
      .addTo(map);
    markersRef.current.push(airportMarker);
    boundsPoints.push([airport.lat, airport.lng]);

    // Cab Marker
    const cabPos = cabLocation || airport;
    const cabMarker = L.marker([cabPos.lat, cabPos.lng], { icon: createCabIcon() })
      .bindPopup(`<div class="text-xs p-1 font-semibold text-slate-900">🚕 SkyPool Cab<br/><span class="text-slate-500">Live GPS Location</span></div>`)
      .addTo(map);
    markersRef.current.push(cabMarker);
    boundsPoints.push([cabPos.lat, cabPos.lng]);

    // Drop stops
    stops.forEach((stop, idx) => {
      if (!stop.lat || !stop.lng) return;
      const isYou = currentUserDrop && (stop.id === currentUserDrop.id || stop.isCurrentRider);
      const dropMarker = L.marker([stop.lat, stop.lng], { icon: createDropIcon(idx + 1, isYou) })
        .bindPopup(`<div class="text-xs p-1"><strong>Stop ${idx + 1}: ${stop.name || stop.destination}</strong><br/>${isYou ? '<span class="text-emerald-600 font-bold">Your Drop-off</span>' : 'Co-passenger drop'}</div>`)
        .addTo(map);
      markersRef.current.push(dropMarker);
      boundsPoints.push([stop.lat, stop.lng]);
    });

    // Draw route polyline
    const routeCoordinates = activeRoutePolyline || [
      [airport.lat, airport.lng],
      ...stops.filter(s => s.lat && s.lng).map(s => [s.lat, s.lng])
    ];

    if (routeCoordinates.length >= 2) {
      const polyline = L.polyline(routeCoordinates, {
        color: '#0284c7',
        weight: 4,
        opacity: 0.85,
        dashArray: '8, 8',
        lineCap: 'round',
        lineJoin: 'round'
      }).addTo(map);
      polylineRef.current = polyline;
    }

    if (boundsPoints.length > 0) {
      try {
        const bounds = L.latLngBounds(boundsPoints);
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
      } catch (err) {}
    }

    setTimeout(() => {
      map.invalidateSize();
    }, 200);

  }, [airport, cabLocation, stops, currentUserDrop, activeRoutePolyline]);

  return (
    <div className={`relative ${className}`}>
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      <div className="absolute bottom-2 left-2 z-10 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-200 text-[11px] text-slate-700 font-medium flex items-center space-x-3 shadow-md pointer-events-none">
        <span className="flex items-center space-x-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block"></span>
          <span>Airport Hub</span>
        </span>
        <span className="flex items-center space-x-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>
          <span>Active Cab</span>
        </span>
        <span className="flex items-center space-x-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
          <span>Your Drop</span>
        </span>
      </div>
    </div>
  );
}

export default function MapView({
  mapProvider = 'google',
  googleApiKey = '',
  airport = { lat: 19.0902, lng: 72.8628, name: 'Mumbai Airport T2' },
  cabLocation = null,
  stops = [],
  currentUserDrop = null,
  activeRoutePolyline = null,
  onOpenApiKeyModal = () => {},
  className = "h-80 w-full rounded-2xl overflow-hidden border border-slate-800"
}) {
  const hasKey = googleApiKey && googleApiKey.trim().length > 0;

  if (mapProvider === 'google' && hasKey) {
    return (
      <GoogleMapView
        apiKey={googleApiKey}
        airport={airport}
        cabLocation={cabLocation}
        stops={stops}
        currentUserDrop={currentUserDrop}
        onOpenApiKeyModal={onOpenApiKeyModal}
        className={className}
      />
    );
  }

  // Fallback / OpenStreetMap mode
  return (
    <div className="relative">
      <LeafletMap
        airport={airport}
        cabLocation={cabLocation}
        stops={stops}
        currentUserDrop={currentUserDrop}
        activeRoutePolyline={activeRoutePolyline}
        onOpenApiKeyModal={onOpenApiKeyModal}
        className={className}
      />
    </div>
  );
}
