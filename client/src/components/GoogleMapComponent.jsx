import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  APIProvider,
  Map,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';

/**
 * RoutePolylineRenderer: Decodes and draws a Google Routes encoded polyline on the live map
 */
const RoutePolylineRenderer = ({ encodedPolyline, origin, destination }) => {
  const map = useMap();
  const geometryLib = useMapsLibrary('geometry');
  const polylineRef = useRef(null);

  useEffect(() => {
    if (!map) return;

    // Clean up previous polyline
    if (polylineRef.current) {
      polylineRef.current.setMap(null);
      polylineRef.current = null;
    }

    if (!encodedPolyline && (!origin || !destination)) return;

    let path = [];
    if (encodedPolyline && geometryLib && window.google?.maps?.geometry?.encoding) {
      path = window.google.maps.geometry.encoding.decodePath(encodedPolyline);
    } else if (origin && destination) {
      path = [
        { lat: origin.lat, lng: origin.lng },
        { lat: destination.lat, lng: destination.lng },
      ];
    }

    if (path.length > 0 && window.google?.maps?.Polyline) {
      const poly = new window.google.maps.Polyline({
        path,
        map,
        geodesic: true,
        strokeColor: '#10b981', // emerald-500
        strokeOpacity: 0.9,
        strokeWeight: 5,
      });
      polylineRef.current = poly;

      // Fit bounds to show entire route
      const bounds = new window.google.maps.LatLngBounds();
      path.forEach((pt) => bounds.extend(pt));
      map.fitBounds(bounds, { top: 60, bottom: 60, left: 60, right: 60 });
    }

    return () => {
      if (polylineRef.current) {
        polylineRef.current.setMap(null);
        polylineRef.current = null;
      }
    };
  }, [map, encodedPolyline, origin, destination, geometryLib]);

  return null;
};

/**
 * CameraRecenter: Smoothly pans map when center prop changes
 */
const CameraRecenter = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (map && center) {
      map.panTo(center);
      if (zoom) map.setZoom(zoom);
    }
  }, [map, center, zoom]);
  return null;
};

/**
 * FallbackInteractiveMap: Renders an interactive canvas/vector map when Google Maps API key is not yet set
 */
const FallbackInteractiveMap = ({
  center,
  zoom = 13,
  listings = [],
  selectedListing,
  onSelectListing,
  userLocation,
  activeRoute,
}) => {
  const [currentZoom, setCurrentZoom] = useState(zoom);

  return (
    <div className="relative w-full h-full bg-[#f4f5f7] rounded-2xl overflow-hidden border border-neutral-200 select-none">
      {/* Light vector street and park backdrop */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none opacity-60"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Soft green parks */}
        <path d="M 60 120 Q 150 100 200 180 Q 240 240 180 280 Q 90 290 60 220 Z" fill="#e2f0d9" />
        <path d="M 450 380 Q 560 360 620 440 Q 640 540 520 580 Q 420 560 410 460 Z" fill="#e2f0d9" />
        <path d="M 220 520 Q 340 500 380 600 Q 340 680 240 660 Q 180 620 200 550 Z" fill="#e2f0d9" />

        {/* Soft grey road lines */}
        <line x1="0" y1="180" x2="800" y2="240" stroke="#ffffff" strokeWidth="12" />
        <line x1="0" y1="180" x2="800" y2="240" stroke="#e0e3e7" strokeWidth="2" />

        <line x1="300" y1="0" x2="420" y2="800" stroke="#ffffff" strokeWidth="14" />
        <line x1="300" y1="0" x2="420" y2="800" stroke="#e0e3e7" strokeWidth="2" />

        <line x1="0" y1="460" x2="800" y2="400" stroke="#ffffff" strokeWidth="10" />
        <line x1="0" y1="460" x2="800" y2="400" stroke="#e0e3e7" strokeWidth="1.5" />

        <line x1="140" y1="0" x2="260" y2="800" stroke="#ffffff" strokeWidth="8" />
        <line x1="550" y1="0" x2="520" y2="800" stroke="#ffffff" strokeWidth="9" />
      </svg>

      {/* Prominent City Center Label */}
      <div className="absolute top-[32%] left-[40%] -translate-x-1/2 -translate-y-1/2 pointer-events-none text-center">
        <span className="text-xl sm:text-2xl font-black text-neutral-800 tracking-tight">
          Bengaluru
        </span>
      </div>

      {/* Locality Labels */}
      <div className="absolute top-[28%] right-[22%] pointer-events-none text-center">
        <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
          Indiranagar
        </span>
      </div>

      <div className="absolute bottom-[24%] right-[24%] pointer-events-none text-center">
        <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
          Koramangala
        </span>
      </div>

      <div className="absolute bottom-[16%] left-[24%] pointer-events-none text-center">
        <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
          Jayanagar
        </span>
      </div>

      <div className="absolute bottom-[8%] left-[34%] pointer-events-none text-center">
        <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
          BTM Layout
        </span>
      </div>

      <div className="absolute bottom-[8%] right-[32%] pointer-events-none text-center">
        <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
          HSR Layout
        </span>
      </div>

      {/* Interactive Parking Spot Markers */}
      <div className="absolute inset-0 pointer-events-auto">
        {listings.map((spot, idx) => {
          if (!spot.location?.coordinates) return null;
          const [lng, lat] = spot.location.coordinates;
          // Calculate screen position relative to center
          const scale = 1800 * (currentZoom / 13);
          const dLng = (lng - center.lng) * scale;
          const dLat = (center.lat - lat) * scale;
          const posX = `calc(50% + ${dLng}px)`;
          const posY = `calc(50% + ${dLat}px)`;

          const isSelected = selectedListing?._id === spot._id;

          return (
            <div
              key={spot._id}
              onClick={() => onSelectListing(spot)}
              style={{ left: posX, top: posY }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all duration-200 z-20 ${
                isSelected ? 'scale-110 z-30' : 'hover:scale-110'
              }`}
            >
              {isSelected && (
                <div className="absolute -inset-4 rounded-full bg-black/10 animate-pulse pointer-events-none" />
              )}
              {/* Circular black pin with white P */}
              <div
                className={`w-7 h-7 rounded-full bg-black text-white font-bold text-xs flex items-center justify-center shadow-md border-2 border-white transition-transform ${
                  isSelected ? 'ring-2 ring-black' : ''
                }`}
                title={spot.title}
              >
                P
              </div>
            </div>
          );
        })}
      </div>

      {/* Zoom Controls (+ / -) */}
      <div className="absolute bottom-4 right-4 z-20 flex flex-col bg-white rounded-xl border border-neutral-200 shadow-md overflow-hidden">
        <button
          type="button"
          onClick={() => setCurrentZoom((z) => Math.min(z + 1, 18))}
          className="w-8 h-8 flex items-center justify-center text-neutral-700 hover:text-black hover:bg-neutral-50 font-bold text-base border-b border-neutral-100"
          aria-label="Zoom in"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => setCurrentZoom((z) => Math.max(z - 1, 10))}
          className="w-8 h-8 flex items-center justify-center text-neutral-700 hover:text-black hover:bg-neutral-50 font-bold text-base"
          aria-label="Zoom out"
        >
          −
        </button>
      </div>
    </div>
  );
};

/**
 * Main GoogleMapComponent
 */
export const GoogleMapComponent = ({
  center = { lat: 12.9716, lng: 77.5946 }, // Default Bengaluru Center
  zoom = 13,
  listings = [],
  selectedListing,
  onSelectListing,
  userLocation,
  activeRoute,
  onMapClick,
}) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const isKeyAvailable = Boolean(
    apiKey &&
    typeof apiKey === 'string' &&
    apiKey.trim().length > 0 &&
    !apiKey.includes('your_google_maps')
  );

  // If no valid API key is present in client .env, render the interactive radar map fallback
  if (!isKeyAvailable) {
    return (
      <FallbackInteractiveMap
        center={center}
        zoom={zoom}
        listings={listings}
        selectedListing={selectedListing}
        onSelectListing={onSelectListing}
        userLocation={userLocation}
        activeRoute={activeRoute}
      />
    );
  }

  return (
    <div className="w-full h-full rounded-2xl overflow-hidden border border-slate-800 shadow-2xl relative">
      <APIProvider
        apiKey={apiKey}
        libraries={['places', 'geometry', 'routes']}
      >
        <Map
          defaultCenter={center}
          defaultZoom={zoom}
          mapId="DEMO_MAP_ID"
          internalUsageAttributionIds={['gmp_git_agentskills_v1']}
          gestureHandling="greedy"
          disableDefaultUI={false}
          className="w-full h-full"
          onClick={onMapClick}
        >
          <CameraRecenter center={center} zoom={zoom} />

          {/* User Location Search Pin */}
          {userLocation && (
            <AdvancedMarker position={userLocation} title="Your Search Location">
              <Pin
                background="#3b82f6"
                glyphColor="#ffffff"
                borderColor="#1e40af"
                scale={1.1}
              />
            </AdvancedMarker>
          )}

          {/* Parking Listing Markers */}
          {listings.map((spot) => {
            if (!spot.location?.coordinates) return null;
            const [lng, lat] = spot.location.coordinates;
            const isSelected = selectedListing?._id === spot._id;

            return (
              <AdvancedMarker
                key={spot._id}
                position={{ lat, lng }}
                onClick={() => onSelectListing(spot)}
                title={spot.title}
              >
                <div
                  className={`cursor-pointer transition-all duration-200 transform ${
                    isSelected ? 'scale-125 z-30' : 'hover:scale-110'
                  }`}
                >
                  {isSelected && (
                    <div className="absolute -inset-4 rounded-full bg-black/10 animate-pulse pointer-events-none" />
                  )}
                  <div
                    className={`w-7 h-7 rounded-full bg-black text-white font-bold text-xs flex items-center justify-center shadow-md border-2 border-white transition-all ${
                      isSelected ? 'ring-2 ring-black' : ''
                    }`}
                  >
                    P
                  </div>
                </div>
              </AdvancedMarker>
            );
          })}

          {/* InfoWindow for selected listing */}
          {selectedListing && selectedListing.location?.coordinates && (
            <InfoWindow
              position={{
                lat: selectedListing.location.coordinates[1],
                lng: selectedListing.location.coordinates[0],
              }}
              onCloseClick={() => onSelectListing(null)}
            >
              <div className="p-1 max-w-[240px] text-slate-900 space-y-1">
                <h4 className="font-bold text-sm leading-snug">{selectedListing.title}</h4>
                <p className="text-xs text-slate-600">{selectedListing.address}</p>
                <div className="flex items-center justify-between text-xs pt-1 font-semibold">
                  <span className="text-emerald-700">₹{selectedListing.hourlyRate}/hr</span>
                  <span className="text-slate-700">{selectedListing.availableSpots} spots</span>
                </div>
                {selectedListing.distanceKm !== undefined && (
                  <p className="text-[11px] text-blue-700 font-medium">
                    📍 {selectedListing.distanceKm} km away
                  </p>
                )}
              </div>
            </InfoWindow>
          )}

          {/* Polyline Route Renderer */}
          {activeRoute && (
            <RoutePolylineRenderer
              encodedPolyline={activeRoute.encodedPolyline}
              origin={activeRoute.origin}
              destination={activeRoute.destination}
            />
          )}
        </Map>
      </APIProvider>
    </div>
  );
};

export default GoogleMapComponent;

