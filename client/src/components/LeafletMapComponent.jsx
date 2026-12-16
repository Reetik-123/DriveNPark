import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getListingPhotoUrl(spot) {
  const first = spot?.photos?.[0];
  if (!first) return '';
  if (typeof first === 'string') return first;
  return first.secureUrl || first.url || '';
}

function createParkingPinIcon(isSelected) {
  const size = isSelected ? 34 : 28;
  const bg = isSelected ? '#2563EB' : '#0F172A';
  const ring = isSelected ? 'box-shadow: 0 0 0 5px rgba(37,99,235,0.22), 0 4px 10px rgba(15,23,42,0.28);' : 'box-shadow: 0 2px 6px rgba(15,23,42,0.25);';
  return L.divIcon({
    className: 'drivenpark-map-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};color:#ffffff;border:2px solid #ffffff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:${isSelected ? 13 : 11}px;font-family:'Plus Jakarta Sans',sans-serif;${ring}cursor:pointer;">P</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function createUserPinIcon() {
  return L.divIcon({
    className: 'drivenpark-user-pin',
    html: `<div style="width:18px;height:18px;border-radius:9999px;background:#2563EB;border:3px solid #ffffff;box-shadow:0 0 0 6px rgba(37,99,235,0.22), 0 2px 6px rgba(15,23,42,0.25);"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

/**
 * Reusable Leaflet + OpenStreetMap Map Component
 * Supports multiple parking markers, clickable popups, user/origin pin,
 * OSRM driving route polylines, and automatic ResizeObserver sizing.
 */
export const LeafletMapComponent = ({
  center = { lat: 20.5937, lng: 78.9629 },
  zoom = 13,
  listings = [],
  selectedListing = null,
  onSelectListing,
  onOpenListing,
  userLocation = null,
  activeRoute = null,
  onMapClick,
  className = '',
}) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);
  const userMarkerRef = useRef(null);
  const routeLayerRef = useRef(null);
  const markerByIdRef = useRef(new Map());

  // Initialize Leaflet map instance once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialLat = Number(center?.lat) || 20.5937;
    const initialLng = Number(center?.lng) || 78.9629;

    const map = L.map(containerRef.current, {
      center: [initialLat, initialLng],
      zoom,
      zoomControl: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    if (onMapClick) {
      map.on('click', (e) => {
        onMapClick({ lat: e.latlng.lat, lng: e.latlng.lng });
      });
    }

    // Ensure proper map sizing when inside tabs, modals, or responsive splits
    const resizeObserver = new ResizeObserver(() => {
      if (mapRef.current) {
        mapRef.current.invalidateSize();
      }
    });
    resizeObserver.observe(containerRef.current);
    const timer = setTimeout(() => {
      if (mapRef.current) mapRef.current.invalidateSize();
    }, 150);

    return () => {
      clearTimeout(timer);
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      routeLayerRef.current = null;
      userMarkerRef.current = null;
      markerByIdRef.current.clear();
    };
  }, []);

  // Recenter map when center/zoom props change (unless an active route is fitted)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !center) return;
    const lat = Number(center.lat);
    const lng = Number(center.lng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return;

    if (!activeRoute) {
      map.setView([lat, lng], zoom, { animate: true });
    }
  }, [center?.lat, center?.lng, zoom, activeRoute]);

  // Render parking listing markers & popups
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    markerByIdRef.current.clear();

    listings.forEach((spot) => {
      const coords = spot?.location?.coordinates;
      if (!Array.isArray(coords) || coords.length !== 2) return;
      const [lng, lat] = coords;
      if (Number.isNaN(Number(lat)) || Number.isNaN(Number(lng))) return;

      const isSelected = selectedListing?._id === spot._id;
      const marker = L.marker([Number(lat), Number(lng)], {
        icon: createParkingPinIcon(isSelected),
        zIndexOffset: isSelected ? 500 : 0,
      });

      const photoUrl = getListingPhotoUrl(spot);
      const distanceVal = spot.distanceKm ?? spot.distanceInKm;
      const popupHtml = `
        <div style="min-width:200px;max-width:230px;font-family:'Inter',sans-serif;color:#0F172A;">
          ${
            photoUrl
              ? `<img src="${escapeHtml(photoUrl)}" alt="${escapeHtml(spot.title)}" style="width:100%;height:92px;object-fit:cover;border-radius:8px;margin-bottom:8px;" />`
              : ''
          }
          <div style="font-weight:700;font-size:13px;line-height:1.3;margin-bottom:3px;">${escapeHtml(spot.title)}</div>
          <div style="font-size:11px;color:#475569;margin-bottom:6px;">${escapeHtml(spot.address || '')}${spot.city ? `, ${escapeHtml(spot.city)}` : ''}</div>
          <div style="display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:700;padding-top:4px;border-top:1px solid #F1F5F9;">
            <span style="color:#2563EB;">&#8377;${escapeHtml(spot.hourlyRate)}/hr</span>
            <span style="color:#065F46;">${escapeHtml(spot.availableSpots)} spots</span>
          </div>
          ${
            distanceVal !== undefined && distanceVal !== null
              ? `<div style="font-size:11px;color:#475569;margin-top:4px;">${escapeHtml(distanceVal)} km away</div>`
              : ''
          }
          ${
            onOpenListing
              ? `<button type="button" data-open-listing="${escapeHtml(spot._id)}" style="margin-top:8px;width:100%;padding:6px 10px;border-radius:8px;background:#2563EB;color:#ffffff;font-size:11px;font-weight:600;border:none;cursor:pointer;">Open Details &rarr;</button>`
              : ''
          }
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('click', () => {
        if (onSelectListing) onSelectListing(spot);
      });
      marker.on('popupopen', (e) => {
        if (!onOpenListing) return;
        const popupEl = e.popup.getElement();
        const btn = popupEl?.querySelector(`[data-open-listing="${spot._id}"]`);
        if (btn) {
          btn.onclick = () => onOpenListing(spot);
        }
      });

      marker.addTo(layer);
      markerByIdRef.current.set(spot._id, marker);
    });

    if (selectedListing?._id) {
      const selectedMarker = markerByIdRef.current.get(selectedListing._id);
      if (selectedMarker && !activeRoute) {
        selectedMarker.openPopup();
      }
    }
  }, [listings, selectedListing?._id, activeRoute]);

  // Render user/origin location marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (userMarkerRef.current) {
      map.removeLayer(userMarkerRef.current);
      userMarkerRef.current = null;
    }

    if (userLocation && !Number.isNaN(Number(userLocation.lat)) && !Number.isNaN(Number(userLocation.lng))) {
      userMarkerRef.current = L.marker(
        [Number(userLocation.lat), Number(userLocation.lng)],
        { icon: createUserPinIcon(), zIndexOffset: 600 }
      )
        .bindPopup('<div style="font-size:12px;font-weight:600;color:#0F172A;">Your Starting Location</div>')
        .addTo(map);
    }
  }, [userLocation?.lat, userLocation?.lng]);

  // Render OSRM driving route polyline and fit map bounds
  useEffect(() => {
    const map = mapRef.current;
    const layer = routeLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (!activeRoute) return;

    let latLngs = [];
    if (Array.isArray(activeRoute.coordinates) && activeRoute.coordinates.length > 0) {
      latLngs = activeRoute.coordinates;
    } else if (Array.isArray(activeRoute.geometry?.coordinates) && activeRoute.geometry.coordinates.length > 0) {
      latLngs = activeRoute.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
    }

    if (latLngs.length > 1) {
      const polyline = L.polyline(latLngs, {
        color: '#2563EB',
        weight: 5,
        opacity: 0.9,
      }).addTo(layer);

      map.fitBounds(polyline.getBounds(), { padding: [48, 48] });
    }
  }, [activeRoute]);

  return (
    <div
      ref={containerRef}
      className={`w-full h-full min-h-[200px] rounded-2xl overflow-hidden bg-[#F1F5F9] relative z-0 ${className}`}
    />
  );
};

export default LeafletMapComponent;
