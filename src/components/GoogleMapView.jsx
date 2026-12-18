import React, { useEffect, useRef, useState } from 'react';
import { Key, AlertTriangle, ExternalLink, RefreshCw } from 'lucide-react';

// Google Maps Night / Dark Airport Theme
const DARK_MAP_STYLE = [
  { elementType: "geometry", stylers: [{ color: "#17263c" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#242f3e" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#746855" }] },
  {
    featureType: "administrative.locality",
    elementType: "labels.text.fill",
    stylers: [{ color: "#d59563" }]
  },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{ color: "#d59563" }]
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#263c3f" }]
  },
  {
    featureType: "poi.park",
    elementType: "labels.text.fill",
    stylers: [{ color: "#6b9a76" }]
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#38414e" }]
  },
  {
    featureType: "road",
    elementType: "geometry.stroke",
    stylers: [{ color: "#212a37" }]
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{ color: "#9ca5b3" }]
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#0284c7" }]
  },
  {
    featureType: "road.highway",
    elementType: "geometry.stroke",
    stylers: [{ color: "#0369a1" }]
  },
  {
    featureType: "road.highway",
    elementType: "labels.text.fill",
    stylers: [{ color: "#e0f2fe" }]
  },
  {
    featureType: "transit",
    elementType: "geometry",
    stylers: [{ color: "#2f3948" }]
  },
  {
    featureType: "transit.station",
    elementType: "labels.text.fill",
    stylers: [{ color: "#d59563" }]
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#0b1528" }]
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#515c6d" }]
  },
  {
    featureType: "water",
    elementType: "labels.text.stroke",
    stylers: [{ color: "#17263c" }]
  }
];

export default function GoogleMapView({
  apiKey,
  airport = { lat: 19.0902, lng: 72.8628, name: 'Mumbai Airport T2' },
  cabLocation = null,
  stops = [],
  currentUserDrop = null,
  onOpenApiKeyModal = () => {},
  className = "h-80 w-full rounded-2xl overflow-hidden border border-slate-800"
}) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const polylineRef = useRef(null);
  const [loadError, setLoadError] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // If no API key provided, signal fallback
    if (!apiKey || apiKey.trim().length === 0) {
      setIsLoaded(false);
      return;
    }

    let isMounted = true;
    const scriptId = 'google-maps-script';
    let script = document.getElementById(scriptId);

    const initMap = () => {
      if (!isMounted || !mapRef.current || !window.google || !window.google.maps) return;

      try {
        const center = new window.google.maps.LatLng(airport.lat, airport.lng);
        const map = new window.google.maps.Map(mapRef.current, {
          center,
          zoom: 12,
          styles: DARK_MAP_STYLE,
          disableDefaultUI: false,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true
        });

        mapInstanceRef.current = map;
        setIsLoaded(true);
        setLoadError(null);
      } catch (err) {
        console.error('Error initializing Google Maps:', err);
        setLoadError(err.message || 'Failed to initialize map');
      }
    };

    // Global Google Maps Auth Failure listener
    window.gm_authFailure = () => {
      if (isMounted) {
        setLoadError('Google Maps API Key Error: Authentication failed or key is restricted.');
      }
    };

    if (!window.google || !window.google.maps) {
      if (!script) {
        script = document.createElement('script');
        script.id = scriptId;
        script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey.trim())}&libraries=places,geometry`;
        script.async = true;
        script.defer = true;
        script.onload = initMap;
        script.onerror = () => {
          if (isMounted) setLoadError('Could not load Google Maps API script.');
        };
        document.head.appendChild(script);
      } else {
        script.onload = initMap;
      }
    } else {
      initMap();
    }

    return () => {
      isMounted = false;
    };
  }, [apiKey]);

  // Update Markers and Polyline whenever data changes
  useEffect(() => {
    if (!mapInstanceRef.current || !window.google || !window.google.maps) return;
    const map = mapInstanceRef.current;

    // Clear previous markers
    markersRef.current.forEach(m => m.setMap(null));
    markersRef.current = [];
    if (polylineRef.current) {
      polylineRef.current.setMap(null);
      polylineRef.current = null;
    }

    const bounds = new window.google.maps.LatLngBounds();

    // 1. Airport Marker
    const airportPos = new window.google.maps.LatLng(airport.lat, airport.lng);
    bounds.extend(airportPos);

    const airportMarker = new window.google.maps.Marker({
      position: airportPos,
      map,
      title: airport.name,
      icon: {
        path: window.google.maps.SymbolPath.CIRCLE,
        scale: 10,
        fillColor: '#0284c7',
        fillOpacity: 1,
        strokeColor: '#ffffff',
        strokeWeight: 2
      }
    });

    const airportInfoWindow = new window.google.maps.InfoWindow({
      content: `<div style="color:#0f172a;padding:4px;font-family:sans-serif;">
                  <strong style="font-size:12px;">🛫 ${airport.name}</strong><br/>
                  <span style="font-size:11px;color:#64748b;">Designated Terminal Pickup Zone</span>
                </div>`
    });
    airportMarker.addListener('click', () => airportInfoWindow.open(map, airportMarker));
    markersRef.current.push(airportMarker);

    // 2. Active Cab Marker
    const cabPos = cabLocation || airport;
    const cabLatLng = new window.google.maps.LatLng(cabPos.lat, cabPos.lng);
    bounds.extend(cabLatLng);

    const cabMarker = new window.google.maps.Marker({
      position: cabLatLng,
      map,
      title: 'SkyPool Cab',
      icon: {
        path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
        scale: 6,
        fillColor: '#f59e0b',
        fillOpacity: 1,
        strokeColor: '#ffffff',
        strokeWeight: 2,
        rotation: 45
      }
    });

    const cabInfoWindow = new window.google.maps.InfoWindow({
      content: `<div style="color:#0f172a;padding:4px;font-family:sans-serif;">
                  <strong style="font-size:12px;">🚕 SkyPool Shared Cab</strong><br/>
                  <span style="font-size:11px;color:#64748b;">Live GPS Location</span>
                </div>`
    });
    cabMarker.addListener('click', () => cabInfoWindow.open(map, cabMarker));
    markersRef.current.push(cabMarker);

    // 3. Drop Off Pins
    const pathCoordinates = [airportPos];

    stops.forEach((stop, index) => {
      if (!stop.lat || !stop.lng) return;
      const dropLatLng = new window.google.maps.LatLng(stop.lat, stop.lng);
      bounds.extend(dropLatLng);
      pathCoordinates.push(dropLatLng);

      const isYou = currentUserDrop && (stop.id === currentUserDrop.id || stop.isCurrentRider);

      const dropMarker = new window.google.maps.Marker({
        position: dropLatLng,
        map,
        label: {
          text: String(index + 1),
          color: '#ffffff',
          fontWeight: 'bold',
          fontSize: '11px'
        },
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 12,
          fillColor: isYou ? '#10b981' : '#6366f1',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2
        }
      });

      const dropInfoWindow = new window.google.maps.InfoWindow({
        content: `<div style="color:#0f172a;padding:4px;font-family:sans-serif;">
                    <strong style="font-size:12px;">Stop ${index + 1}: ${stop.name || stop.destination}</strong><br/>
                    <span style="font-size:11px;color:${isYou ? '#059669' : '#64748b'};font-weight:${isYou ? 'bold' : 'normal'}">
                      ${isYou ? '✓ Your Destination Drop' : 'Co-Passenger Drop'}
                    </span>
                  </div>`
      });
      dropMarker.addListener('click', () => dropInfoWindow.open(map, dropMarker));
      markersRef.current.push(dropMarker);
    });

    // 4. Connect with Polyline
    if (pathCoordinates.length >= 2) {
      const polyline = new window.google.maps.Polyline({
        path: pathCoordinates,
        geodesic: true,
        strokeColor: '#0284c7',
        strokeOpacity: 0.9,
        strokeWeight: 4
      });
      polyline.setMap(map);
      polylineRef.current = polyline;
    }

    // Fit Bounds smoothly
    try {
      map.fitBounds(bounds, { top: 40, bottom: 40, left: 40, right: 40 });
    } catch (e) {}

  }, [airport, cabLocation, stops, currentUserDrop, isLoaded]);

  return (
    <div className={`relative ${className} bg-slate-950`}>
      {/* Map Container */}
      <div ref={mapRef} className="w-full h-full" />

      {/* Bottom Map Legend */}
      <div className="absolute bottom-3 left-3 z-10 bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-700/60 text-[11px] text-slate-300 flex items-center space-x-3 shadow-lg pointer-events-none">
        <span className="flex items-center space-x-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block"></span>
          <span>Airport T2</span>
        </span>
        <span className="flex items-center space-x-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>
          <span>Cab</span>
        </span>
        <span className="flex items-center space-x-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
          <span>Your Drop</span>
        </span>
      </div>

      {/* Error / Key Prompt Overlay if auth fails */}
      {loadError && (
        <div className="absolute inset-0 z-20 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-3">
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-full border border-amber-500/20">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white">Google Maps API Notice</h4>
            <p className="text-xs text-slate-300 max-w-sm mt-1">{loadError}</p>
          </div>
          <button
            onClick={onOpenApiKeyModal}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow-lg"
          >
            <Key className="w-3.5 h-3.5" />
            <span>Update Google Maps API Key</span>
          </button>
        </div>
      )}
    </div>
  );
}
