import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import api from '../services/api';
import { Crosshair, MapPin, Loader2 } from 'lucide-react';

function createPickerPinIcon() {
  return L.divIcon({
    className: 'drivenpark-picker-pin',
    html: `<div style="width:36px;height:36px;border-radius:9999px;background:#2563EB;color:#ffffff;border:3px solid #ffffff;box-shadow:0 0 0 6px rgba(37,99,235,0.22), 0 4px 12px rgba(15,23,42,0.3);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;font-family:'Plus Jakarta Sans',sans-serif;cursor:grab;">P</div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

/**
 * Interactive Leaflet Location Picker for Providers
 * - Supports draggable marker and click-anywhere-on-map placement
 * - Reverse geocodes marker coordinates via /api/location/reverse
 * - Supports "Use My Current Location" via browser Geolocation API
 */
export const LocationPickerMap = ({
  latitude,
  longitude,
  resolvedAddress = '',
  onLocationChange,
  zoom = 16,
}) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const reverseTimerRef = useRef(null);

  const [reversing, setReversing] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState('');

  const hasValidCoords =
    latitude !== '' &&
    longitude !== '' &&
    latitude !== null &&
    longitude !== null &&
    !Number.isNaN(Number(latitude)) &&
    !Number.isNaN(Number(longitude));

  const triggerReverseGeocode = (lat, lng) => {
    if (reverseTimerRef.current) clearTimeout(reverseTimerRef.current);
    reverseTimerRef.current = setTimeout(async () => {
      setReversing(true);
      try {
        const res = await api.get(
          `/location/reverse?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lng)}`
        );
        if (onLocationChange) {
          onLocationChange({
            lat,
            lng,
            formattedAddress: res.data?.formattedAddress || '',
            addressComponents: res.data?.addressComponents || null,
          });
        }
      } catch {
        // Keep coordinates even if reverse geocoding fails
        if (onLocationChange) {
          onLocationChange({ lat, lng, formattedAddress: '', addressComponents: null });
        }
      } finally {
        setReversing(false);
      }
    }, 350);
  };

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialLat = hasValidCoords ? Number(latitude) : 20.5937;
    const initialLng = hasValidCoords ? Number(longitude) : 78.9629;
    const initialZoom = hasValidCoords ? zoom : 5;

    const map = L.map(containerRef.current, {
      center: [initialLat, initialLng],
      zoom: initialZoom,
      zoomControl: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    map.on('click', (e) => {
      const nextLat = Number(e.latlng.lat.toFixed(6));
      const nextLng = Number(e.latlng.lng.toFixed(6));
      setGeoError('');
      if (onLocationChange) {
        onLocationChange({ lat: nextLat, lng: nextLng });
      }
      triggerReverseGeocode(nextLat, nextLng);
    });

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      if (mapRef.current) mapRef.current.invalidateSize();
    });
    resizeObserver.observe(containerRef.current);

    const timer = setTimeout(() => {
      if (mapRef.current) mapRef.current.invalidateSize();
    }, 150);

    return () => {
      clearTimeout(timer);
      if (reverseTimerRef.current) clearTimeout(reverseTimerRef.current);
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Sync marker position and map center when coordinates change externally
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!hasValidCoords) {
      if (markerRef.current) {
        map.removeLayer(markerRef.current);
        markerRef.current = null;
      }
      return;
    }

    const lat = Number(latitude);
    const lng = Number(longitude);

    if (!markerRef.current) {
      const marker = L.marker([lat, lng], {
        icon: createPickerPinIcon(),
        draggable: true,
      }).addTo(map);

      marker.on('dragend', (e) => {
        const pos = e.target.getLatLng();
        const nextLat = Number(pos.lat.toFixed(6));
        const nextLng = Number(pos.lng.toFixed(6));
        setGeoError('');
        if (onLocationChange) {
          onLocationChange({ lat: nextLat, lng: nextLng });
        }
        triggerReverseGeocode(nextLat, nextLng);
      });

      markerRef.current = marker;
      map.setView([lat, lng], Math.max(map.getZoom(), zoom), { animate: true });
    } else {
      markerRef.current.setLatLng([lat, lng]);
      map.panTo([lat, lng], { animate: true });
      if (map.getZoom() < 13) {
        map.setZoom(zoom);
      }
    }
  }, [latitude, longitude]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }
    setGeoError('');
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        setGeoLoading(false);
        if (mapRef.current) {
          mapRef.current.setView([nextLat, nextLng], 17, { animate: true });
        }
        if (onLocationChange) {
          onLocationChange({ lat: nextLat, lng: nextLng });
        }
        triggerReverseGeocode(nextLat, nextLng);
      },
      (err) => {
        setGeoLoading(false);
        setGeoError(`Unable to get your current location: ${err.message}`);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[#475569] flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
          <span>Click anywhere on the map or drag the blue pin to set the exact parking entrance.</span>
        </p>

        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={geoLoading}
          className="px-3 py-1.5 rounded-[10px] border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
        >
          {geoLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563EB]" />
          ) : (
            <Crosshair className="w-3.5 h-3.5 text-[#2563EB]" />
          )}
          <span>{geoLoading ? 'Locating...' : 'Use My Current Location'}</span>
        </button>
      </div>

      {geoError && (
        <div className="p-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs">
          {geoError}
        </div>
      )}

      <div className="w-full h-[300px] sm:h-[340px] rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#F1F5F9] relative">
        <div ref={containerRef} className="w-full h-full z-0" />
      </div>

      <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="min-w-0 flex-1">
          <span className="font-semibold text-[#0F172A] block">
            {reversing ? 'Resolving nearest address...' : resolvedAddress || (hasValidCoords ? 'Pin placed on map' : 'No location confirmed yet')}
          </span>
          <span className="text-[11px] text-[#475569]">
            {hasValidCoords
              ? 'Coordinates confirmed for map & nearby search'
              : 'Search your address above or click the map to place your pin.'}
          </span>
        </div>
        {hasValidCoords && (
          <span className="font-mono text-[11px] px-2.5 py-1 rounded-lg bg-white border border-[#E2E8F0] text-[#0F172A] shrink-0">
            {Number(latitude).toFixed(5)}, {Number(longitude).toFixed(5)}
          </span>
        )}
      </div>
    </div>
  );
};

export default LocationPickerMap;
