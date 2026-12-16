import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LeafletMapComponent from '../components/LeafletMapComponent';
import { getListingCoverPhoto, handleImageError } from '../utils/imageHelper';
import { formatListingLocation } from '../utils/textHelper';
import {
  Search,
  MapPin,
  Crosshair,
  ArrowRight,
  Car,
  Map,
  List,
  SlidersHorizontal,
  ChevronRight,
  Shield,
  Sparkles,
  Info,
} from 'lucide-react';

const POPULAR_HUBS = [
  { name: 'Bengaluru (Koramangala)', city: 'Bengaluru', lat: 12.9352, lng: 77.6245 },
  { name: 'Bengaluru (Indiranagar)', city: 'Bengaluru', lat: 12.9784, lng: 77.6408 },
  { name: 'New Delhi (Connaught Pl)', city: 'New Delhi', lat: 28.6304, lng: 77.2177 },
  { name: 'Mumbai (Bandra)', city: 'Mumbai', lat: 19.0596, lng: 72.8295 },
  { name: 'Mumbai (Marine Drive)', city: 'Mumbai', lat: 18.9438, lng: 72.8231 },
];

export const ListingsPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { error: toastError } = useToast();

  const initialCity = searchParams.get('city') || searchParams.get('q') || '';
  const [query, setQuery] = useState(initialCity);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Map state (neutral India view until a search or listing center is resolved)
  const [searchLocation, setSearchLocation] = useState({ lat: 20.5937, lng: 78.9629 });
  const [mapZoom, setMapZoom] = useState(5);
  const [userPinLocation, setUserPinLocation] = useState(null);
  const [selectedListing, setSelectedListing] = useState(null);
  const [viewMode, setViewMode] = useState('split'); // 'split' | 'map' | 'list'

  // Filters
  const [parkingType, setParkingType] = useState('ALL');
  const [vehicleType, setVehicleType] = useState('ALL');
  const [sortBy, setSortBy] = useState('distance'); // 'distance' | 'price_low' | 'price_high'

  const listingCardRefs = useRef({});

  const fetchListings = async (searchQuery = query) => {
    setLoading(true);
    setError('');
    try {
      const cleanQuery = (searchQuery || '').trim();
      let endpoint = `/listings?limit=50`;
      if (cleanQuery) {
        endpoint += `&city=${encodeURIComponent(cleanQuery)}`;
      }
      if (parkingType !== 'ALL') {
        endpoint += `&parkingType=${encodeURIComponent(parkingType)}`;
      }
      if (vehicleType !== 'ALL') {
        endpoint += `&vehicleType=${encodeURIComponent(vehicleType)}`;
      }

      const res = await api.get(endpoint);
      let data = res.data?.listings || [];

      if (data.length > 0) {
        setListings(data);
        const firstCoord = data[0].location?.coordinates;
        if (firstCoord && firstCoord.length === 2) {
          setSearchLocation({ lat: firstCoord[1], lng: firstCoord[0] });
          setMapZoom(13);
        }
        setUserPinLocation(null);
      } else if (cleanQuery) {
        // If direct city match returned 0, geocode locality/address via Nominatim and search nearby
        try {
          const geoRes = await api.get(`/location/geocode?address=${encodeURIComponent(cleanQuery)}`);
          const geoLoc = geoRes.data?.location;
          if (geoLoc && typeof geoLoc.lat === 'number' && typeof geoLoc.lng === 'number') {
            setSearchLocation({ lat: geoLoc.lat, lng: geoLoc.lng });
            setUserPinLocation({ lat: geoLoc.lat, lng: geoLoc.lng });
            setMapZoom(13);

            let nearbyEndpoint = `/listings/nearby?latitude=${geoLoc.lat}&longitude=${geoLoc.lng}&radius=15000&limit=50`;
            if (parkingType !== 'ALL') {
              nearbyEndpoint += `&parkingType=${encodeURIComponent(parkingType)}`;
            }
            if (vehicleType !== 'ALL') {
              nearbyEndpoint += `&vehicleType=${encodeURIComponent(vehicleType)}`;
            }

            const nearbyRes = await api.get(nearbyEndpoint);
            data = nearbyRes.data?.listings || [];
            setListings(data);
            if (data.length === 0) {
              setError(`No available approved parking spaces found near "${cleanQuery}".`);
            }
          } else {
            setListings([]);
            setError(`No available approved parking spaces found in "${cleanQuery}".`);
          }
        } catch (geoErr) {
          setListings([]);
          const geoMsg =
            geoErr.response?.data?.message ||
            `Could not locate "${cleanQuery}" or find nearby parking spaces.`;
          setError(geoMsg);
        }
      } else {
        setListings([]);
        setUserPinLocation(null);
      }
    } catch (err) {
      console.warn('Failed to load listings:', err);
      const msg = err.response?.data?.message || err.customMessage || 'Failed to search listings.';
      setError(msg);
      toastError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListings(initialCity);
  }, [parkingType, vehicleType]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchListings(query);
  };

  const handleSelectHub = (hub) => {
    setQuery(hub.city);
    setSearchLocation({ lat: hub.lat, lng: hub.lng });
    setMapZoom(13);
    fetchListings(hub.city);
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }

    setLoading(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setSearchLocation({ lat: latitude, lng: longitude });
        setUserPinLocation({ lat: latitude, lng: longitude });
        setMapZoom(13);
        setQuery('My Location');

        try {
          let nearbyEndpoint = `/listings/nearby?latitude=${latitude}&longitude=${longitude}&radius=15000&limit=50`;
          if (parkingType !== 'ALL') {
            nearbyEndpoint += `&parkingType=${encodeURIComponent(parkingType)}`;
          }
          if (vehicleType !== 'ALL') {
            nearbyEndpoint += `&vehicleType=${encodeURIComponent(vehicleType)}`;
          }
          const res = await api.get(nearbyEndpoint);
          const nearby = res.data?.listings || [];
          setListings(nearby);
          if (nearby.length === 0) {
            setError('No parking spaces found within 15 km of your current location.');
          }
        } catch (err) {
          const msg = err.response?.data?.message || 'Failed to search nearby parking spaces.';
          setError(msg);
          toastError(msg);
        } finally {
          setLoading(false);
        }
      },
      (geoErr) => {
        setLoading(false);
        setError(`Unable to retrieve your location: ${geoErr.message}`);
      }
    );
  };

  // Sort filtered listings
  const sortedListings = [...listings].sort((a, b) => {
    if (sortBy === 'price_low') {
      return (a.hourlyRate || 0) - (b.hourlyRate || 0);
    }
    if (sortBy === 'price_high') {
      return (b.hourlyRate || 0) - (a.hourlyRate || 0);
    }
    // Default: distance if present
    if (a.distanceInKm && b.distanceInKm) {
      return a.distanceInKm - b.distanceInKm;
    }
    return 0;
  });

  const handleSelectMarker = (listing) => {
    setSelectedListing(listing);
    if (listing?._id && listingCardRefs.current[listing._id]) {
      listingCardRefs.current[listing._id].scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  };

  return (
    <div className="py-8 sm:py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Top Header */}
      <div className="space-y-1.5 border-b border-[#E2E8F0] pb-5">
        <span className="eyebrow text-[#2563EB] block font-semibold">
          FIND PARKING // MARKETPLACE
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-[-0.02em]">
          Find a parking space
        </h1>
        <p className="text-xs sm:text-sm text-[#475569] max-w-2xl">
          Search nearby parking spots, compare verified options, and reserve in seconds.
        </p>
      </div>

      {/* Prominent Search Container */}
      <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-3.5 sm:p-4 shadow-subtle space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row items-center gap-2.5">
          <div className="relative flex-1 w-full flex items-center bg-[#F8FAFC] border border-[#CBD5E1] rounded-[10px] px-3 py-2.5 focus-within:bg-white focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/15 transition-all">
            <MapPin className="w-4 h-4 text-[#94A3B8] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by city, locality or landmark (e.g. Chandigarh, Bandra)..."
              className="w-full pl-2.5 text-xs sm:text-sm bg-transparent text-[#0F172A] placeholder-[#94A3B8] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleUseCurrentLocation}
            className="w-full sm:w-auto px-4 py-2.5 rounded-[10px] border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC] font-semibold text-xs sm:text-[13px] flex items-center justify-center gap-2 transition-all shrink-0 bg-white"
          >
            <Crosshair className="w-4 h-4 text-[#2563EB]" />
            <span>My Location</span>
          </button>

          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-2.5 rounded-[10px] bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-xs sm:text-[13px] flex items-center justify-center gap-2 transition-all shrink-0 shadow-xs"
          >
            <Search className="w-4 h-4 stroke-[2.2]" />
            <span>Search</span>
          </button>
        </form>

        {/* Popular Hubs Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pt-1 no-scrollbar text-xs">
          <span className="font-semibold text-neutral-400 whitespace-nowrap">
            Popular Hubs:
          </span>
          {POPULAR_HUBS.map((hub) => (
            <button
              key={hub.name}
              type="button"
              onClick={() => handleSelectHub(hub)}
              className="px-3 py-1 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-medium whitespace-nowrap transition-colors"
            >
              {hub.name}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Bar & View Toggle */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-1">
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
          {/* Parking Type */}
          <select
            value={parkingType}
            onChange={(e) => setParkingType(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white border border-neutral-200 text-neutral-800 font-medium focus:outline-none focus:border-black transition-colors"
          >
            <option value="ALL">All Parking Types</option>
            <option value="COVERED">Covered</option>
            <option value="OPEN">Open</option>
            <option value="BASEMENT">Basement</option>
            <option value="GATED">Gated</option>
          </select>

          {/* Vehicle Type */}
          <select
            value={vehicleType}
            onChange={(e) => setVehicleType(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white border border-neutral-200 text-neutral-800 font-medium focus:outline-none focus:border-black transition-colors"
          >
            <option value="ALL">All Vehicles</option>
            <option value="CAR">Car</option>
            <option value="BIKE">Bike</option>
            <option value="SUV">SUV</option>
          </select>

          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white border border-neutral-200 text-neutral-800 font-medium focus:outline-none focus:border-black transition-colors"
          >
            <option value="distance">Sort by Distance</option>
            <option value="price_low">Price: Low to High</option>
            <option value="price_high">Price: High to Low</option>
          </select>
        </div>

        {/* Map / List View Switcher */}
        <div className="inline-flex rounded-xl border border-neutral-200 bg-white p-1 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'map' ? 'split' : 'map')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              viewMode === 'map' || viewMode === 'split'
                ? 'bg-black text-white'
                : 'text-neutral-600 hover:text-black'
            }`}
          >
            <Map className="w-3.5 h-3.5" />
            <span>Map</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              viewMode === 'list'
                ? 'bg-black text-white'
                : 'text-neutral-600 hover:text-black'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>List</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[550px] items-start">
        {/* Left Column: Interactive Map */}
        {(viewMode === 'split' || viewMode === 'map') && (
          <div
            className={`${
              viewMode === 'map' ? 'lg:col-span-12 h-[650px]' : 'lg:col-span-7 h-[600px] lg:sticky lg:top-24'
            } rounded-2xl overflow-hidden border border-neutral-200/90 shadow-sm relative`}
          >
            <LeafletMapComponent
              center={searchLocation}
              zoom={mapZoom}
              listings={sortedListings}
              selectedListing={selectedListing}
              userLocation={userPinLocation}
              onSelectListing={handleSelectMarker}
              onOpenListing={(spot) => navigate(`/listings/${spot._id}`)}
            />
          </div>
        )}

        {/* Right Column: Available Parking Spaces */}
        {(viewMode === 'split' || viewMode === 'list') && (
          <div
            className={`${
              viewMode === 'list' ? 'lg:col-span-12' : 'lg:col-span-5'
            } space-y-4`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-neutral-900">
                Available Parking Spaces ({sortedListings.length})
              </h2>
            </div>

            {loading ? (
              <div className="bg-white rounded-2xl border border-neutral-200/80 p-12 text-center text-xs text-neutral-400 animate-pulse">
                Searching available parking spaces...
              </div>
            ) : error ? (
              <div className="bg-neutral-50 rounded-2xl border border-neutral-200 p-8 text-center space-y-2">
                <Info className="w-6 h-6 text-neutral-400 mx-auto" />
                <p className="text-xs font-medium text-neutral-600">{error}</p>
                <button
                  onClick={() => fetchListings('')}
                  className="mt-3 px-4 py-2 rounded-full bg-black text-white text-xs font-semibold hover:bg-neutral-800"
                >
                  View All Listings
                </button>
              </div>
            ) : sortedListings.length === 0 ? (
              <div className="bg-white rounded-2xl border border-neutral-200 p-8 text-center space-y-2">
                <Car className="w-8 h-8 text-neutral-400 mx-auto stroke-[1.5]" />
                <h3 className="text-sm font-bold text-neutral-900">No Parking Spaces Found</h3>
                <p className="text-xs text-neutral-500">
                  Try adjusting your search criteria, vehicle type or clear your filters.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {sortedListings.map((listing) => {
                  const isSelected = selectedListing?._id === listing._id;
                  const photoUrl = getListingCoverPhoto(listing);

                  const locationText = formatListingLocation(listing);

                  const distanceText = listing.distanceInKm
                    ? `${listing.distanceInKm.toFixed(1)} km`
                    : 'Nearby';

                  return (
                    <div
                      key={listing._id}
                      ref={(el) => (listingCardRefs.current[listing._id] = el)}
                      onClick={() => setSelectedListing(listing)}
                      className={`bg-white rounded-[16px] border p-4 sm:p-5 flex gap-4 transition-all cursor-pointer group ${
                        isSelected
                          ? 'border-[#2563EB] ring-2 ring-[#2563EB]/20 shadow-card'
                          : 'border-[#E2E8F0] shadow-subtle hover:border-[#CBD5E1] hover:shadow-card'
                      }`}
                    >
                      {/* Image Thumbnail */}
                      <div className="w-24 h-24 sm:w-32 sm:h-28 rounded-xl overflow-hidden bg-neutral-100 shrink-0 border border-neutral-200/60">
                        <img
                          src={photoUrl}
                          alt={listing.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          loading="lazy"
                          onError={(e) => handleImageError(e)}
                        />
                      </div>

                      {/* Content */}
                      <div className="flex-1 flex flex-col justify-between min-w-0">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display text-sm sm:text-base font-bold text-neutral-900 truncate">
                              {listing.title}
                            </h3>
                            <span className="font-display text-sm sm:text-base font-bold text-neutral-900 shrink-0 whitespace-nowrap tabular-nums">
                              ₹{listing.hourlyRate}
                              <span className="text-xs font-normal text-neutral-500">/hr</span>
                            </span>
                          </div>

                          <p className="text-xs text-neutral-500 truncate mt-0.5 tabular-nums">
                            {locationText} • {distanceText}
                          </p>

                          {/* Badges */}
                          <div className="flex flex-wrap items-center gap-1.5 mt-2">
                            {listing.parkingType && (
                              <span className="px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-700 text-[10px] font-semibold capitalize">
                                {listing.parkingType.toLowerCase()}
                              </span>
                            )}
                            {listing.vehicleTypes?.slice(0, 2).map((v) => (
                              <span
                                key={v}
                                className="px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-700 text-[10px] font-semibold capitalize"
                              >
                                {v.toLowerCase()}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* View Details Action */}
                        <div className="flex items-center justify-end pt-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/listings/${listing._id}`);
                            }}
                            className="px-3.5 py-1.5 rounded-[10px] bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                            aria-label="Book Spot"
                          >
                            <span>Book Spot</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ListingsPage;
