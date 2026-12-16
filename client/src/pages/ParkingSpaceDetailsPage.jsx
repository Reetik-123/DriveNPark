import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LeafletMapComponent from '../components/LeafletMapComponent';
import { getListingPhotos, handleImageError } from '../utils/imageHelper';
import { formatListingLocation } from '../utils/textHelper';
import {
  ArrowLeft,
  MapPin,
  Bookmark,
  Share2,
  Shield,
  ShieldCheck,
  Car,
  Clock,
  Calendar,
  CheckCircle2,
  Lock,
  Layers,
  Sparkles,
  ExternalLink,
  Navigation,
  Crosshair,
  Loader2,
  AlertCircle,
} from 'lucide-react';

const TIME_OPTIONS = [
  '06:00 AM', '07:00 AM', '08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM',
  '12:00 PM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM',
  '06:00 PM', '07:00 PM', '08:00 PM', '09:00 PM', '10:00 PM', '11:00 PM',
];

const parseTimeTo24h = (timeStr) => {
  if (!timeStr) return '10:00';
  const [time, modifier] = timeStr.split(' ');
  let [hours, minutes] = time.split(':');
  if (modifier === 'PM' && hours !== '12') hours = String(parseInt(hours, 10) + 12);
  if (modifier === 'AM' && hours === '12') hours = '00';
  return `${hours.padStart(2, '0')}:${minutes.padStart(2, '0')}`;
};

export const ParkingSpaceDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { success: toastSuccess, error: toastError } = useToast();

  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Bookmark state
  const [isSaved, setIsSaved] = useState(false);

  // Booking Form State
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const [selectedDate, setSelectedDate] = useState(tomorrowStr);
  const [startTime, setStartTime] = useState('10:00 AM');
  const [endTime, setEndTime] = useState('12:00 PM');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');

  // OSRM Driving Directions State
  const [originAddress, setOriginAddress] = useState('');
  const [originCoords, setOriginCoords] = useState(null);
  const [routeData, setRouteData] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState('');

  useEffect(() => {
    let isMounted = true;
    const fetchListing = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/listings/${id}`);
        if (isMounted) {
          setListing(res.data.listing);
          // Check saved status
          const savedIds = JSON.parse(localStorage.getItem('drivenpark_saved_spaces') || '[]');
          setIsSaved(savedIds.includes(res.data.listing?._id));
        }
      } catch (err) {
        if (isMounted) {
          setError(err.response?.data?.message || 'Failed to load parking space details.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchListing();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const toggleBookmark = () => {
    if (!listing) return;
    const savedIds = JSON.parse(localStorage.getItem('drivenpark_saved_spaces') || '[]');
    let updated;
    if (savedIds.includes(listing._id)) {
      updated = savedIds.filter((item) => item !== listing._id);
      setIsSaved(false);
      toastSuccess('Space removed from saved spaces.');
    } else {
      updated = [...savedIds, listing._id];
      setIsSaved(true);
      toastSuccess('Space saved to your bookmarks!');
    }
    localStorage.setItem('drivenpark_saved_spaces', JSON.stringify(updated));
  };

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    toastSuccess('Listing link copied to clipboard!');
  };

  // Duration & Pricing calculation
  const getCalculatedDuration = () => {
    const start24 = parseTimeTo24h(startTime);
    const end24 = parseTimeTo24h(endTime);
    const startDate = new Date(`${selectedDate}T${start24}:00`);
    const endDate = new Date(`${selectedDate}T${end24}:00`);
    const diffMs = endDate.getTime() - startDate.getTime();
    if (diffMs <= 0) return 0;
    return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));
  };

  const durationHours = getCalculatedDuration();
  const hourlyRate = listing?.hourlyRate || 60;
  const totalAmount = durationHours * hourlyRate;

  const handleBookNow = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/listings/${id}` } } });
      return;
    }

    if (durationHours <= 0) {
      setBookingError('End time must be after start time.');
      return;
    }

    setIsSubmitting(true);
    setBookingError('');

    const start24 = parseTimeTo24h(startTime);
    const end24 = parseTimeTo24h(endTime);
    const startIso = new Date(`${selectedDate}T${start24}:00`).toISOString();
    const endIso = new Date(`${selectedDate}T${end24}:00`).toISOString();

    try {
      // 1. Check availability
      const availRes = await api.get(
        `/listings/${listing._id}/availability?startTime=${encodeURIComponent(
          startIso
        )}&endTime=${encodeURIComponent(endIso)}`
      );

      if (!availRes.data?.isAvailable) {
        setBookingError('This space is fully occupied during the selected hours. Please choose another slot.');
        setIsSubmitting(false);
        return;
      }

      // 2. Create booking request
      const bookingRes = await api.post('/bookings', {
        listingId: listing._id,
        startTime: startIso,
        endTime: endIso,
        spotsRequested: 1,
      });

      const newBooking = bookingRes.data?.booking;
      toastSuccess('Booking initiated! Proceeding to checkout.');

      // 3. Navigate to Complete Your Booking checkout screen
      navigate(`/checkout/${newBooking._id}`, {
        state: {
          booking: newBooking,
          listing,
          dateStr: selectedDate,
          startTimeStr: startTime,
          endTimeStr: endTime,
          durationHours,
          totalAmount,
        },
      });
    } catch (err) {
      const msg = err.response?.data?.message || err.customMessage || 'Could not initiate booking.';
      setBookingError(msg);
      toastError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-xs text-neutral-400 animate-pulse">
        Loading parking space details...
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="py-16 max-w-xl mx-auto text-center space-y-4">
        <h2 className="text-xl font-bold text-neutral-900">Listing Not Available</h2>
        <p className="text-xs text-neutral-500">{error || 'Unable to locate this space.'}</p>
        <button
          onClick={() => navigate('/listings')}
          className="px-5 py-2.5 rounded-full bg-black text-white text-xs font-semibold"
        >
          Back to Listings
        </button>
      </div>
    );
  }

  const photos = getListingPhotos(listing);

  const mainPhoto = photos[0];
  const sidePhoto1 = photos[1] || photos[0];
  const sidePhoto2 = photos[2] || photos[0];
  const extraCount = photos.length > 3 ? photos.length - 3 : 0;

  const locationAddress = formatListingLocation(listing);

  const coords = listing.location?.coordinates;
  const mapCenter =
    coords && coords.length === 2 ? { lat: coords[1], lng: coords[0] } : { lat: 12.9716, lng: 77.5946 };

  return (
    <div className="py-6 sm:py-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Back Button */}
      <button
        onClick={() => navigate('/listings')}
        className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-neutral-600 hover:text-black transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Results</span>
      </button>

      {/* Main Grid: Details Left, Booking Panel Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left (8 cols): Gallery & Space Details */}
        <div className="lg:col-span-8 space-y-6">
          {/* Image Gallery */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 h-[320px] sm:h-[400px]">
            {/* Main Big Photo */}
            <div className="md:col-span-8 h-full rounded-2xl overflow-hidden bg-neutral-100 border border-neutral-200/80">
              <img
                src={mainPhoto}
                alt={listing.title}
                className="w-full h-full object-cover"
                onError={(e) => handleImageError(e)}
              />
            </div>

            {/* 2 Supporting Photos */}
            <div className="hidden md:flex md:col-span-4 flex-col gap-3 h-full">
              <div className="flex-1 rounded-2xl overflow-hidden bg-neutral-100 border border-neutral-200/80">
                <img
                  src={sidePhoto1}
                  alt="Parking Angle 1"
                  className="w-full h-full object-cover"
                  onError={(e) => handleImageError(e)}
                />
              </div>
              <div className="flex-1 rounded-2xl overflow-hidden bg-neutral-100 border border-neutral-200/80 relative">
                <img
                  src={sidePhoto2}
                  alt="Parking Angle 2"
                  className="w-full h-full object-cover"
                  onError={(e) => handleImageError(e)}
                />
                {extraCount > 0 && (
                  <div className="absolute inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center text-white font-bold text-sm">
                    +{extraCount}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Title & Actions Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-900">
                {listing.title}
              </h1>
              <p className="text-xs sm:text-sm text-neutral-500 mt-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                <span>
                  {locationAddress} • {listing.distanceInKm ? `${listing.distanceInKm.toFixed(1)} km from your location` : 'Verified space'}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={toggleBookmark}
                className={`p-2.5 rounded-xl border transition-all ${
                  isSaved
                    ? 'bg-neutral-900 text-white border-black'
                    : 'bg-white border-neutral-200 text-neutral-700 hover:text-black hover:border-black'
                }`}
                aria-label="Save space"
              >
                <Bookmark className="w-4 h-4 stroke-[2]" />
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="p-2.5 rounded-xl border border-neutral-200 bg-white text-neutral-700 hover:text-black hover:border-black transition-all"
                aria-label="Share listing"
              >
                <Share2 className="w-4 h-4 stroke-[2]" />
              </button>
            </div>
          </div>

          {/* 4 Feature Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 py-3 border-y border-neutral-200">
            <div className="flex items-center gap-3">
              <Car className="w-5 h-5 text-neutral-800 shrink-0 stroke-[1.75]" />
              <div>
                <p className="text-xs font-bold text-neutral-900">Car Parking</p>
                <p className="text-[11px] text-neutral-400">Cars, Hatchbacks, SUVs</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Layers className="w-5 h-5 text-neutral-800 shrink-0 stroke-[1.75]" />
              <div>
                <p className="text-xs font-bold text-neutral-900 capitalize">
                  {listing.parkingType ? listing.parkingType.toLowerCase() : 'Covered'}
                </p>
                <p className="text-[11px] text-neutral-400">Weather protected</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5 text-neutral-800 shrink-0 stroke-[1.75]" />
              <div>
                <p className="text-xs font-bold text-neutral-900">Secure</p>
                <p className="text-[11px] text-neutral-400">Gated & monitored</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-neutral-800 shrink-0 stroke-[1.75]" />
              <div>
                <p className="text-xs font-bold text-neutral-900">24/7 Access</p>
                <p className="text-[11px] text-neutral-400">Entry anytime</p>
              </div>
            </div>
          </div>

          {/* About this space */}
          <div className="space-y-2">
            <h3 className="text-base font-bold text-neutral-900">About this space</h3>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              {listing.description ||
                'A secure and covered parking space in the heart of the city. Easily accessible, well-lit, and suitable for all standard vehicles and SUVs.'}
            </p>
          </div>

          {/* Location & OSRM Driving Directions Section */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F172A]">Location &amp; Driving Directions</h3>
              <a
                href={`https://www.openstreetmap.org/?mlat=${mapCenter.lat}&mlon=${mapCenter.lng}#map=16/${mapCenter.lat}/${mapCenter.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-[#2563EB] hover:underline flex items-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>View on OpenStreetMap</span>
              </a>
            </div>

            {/* Starting Point & Directions Controls */}
            <div className="bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0] p-4 space-y-3">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!originAddress.trim()) {
                    setRouteError('Please enter a starting address or use your current location.');
                    return;
                  }
                  setRouteLoading(true);
                  setRouteError('');
                  try {
                    const geoRes = await api.get(
                      `/location/geocode?address=${encodeURIComponent(originAddress.trim())}`
                    );
                    const start = geoRes.data?.location;
                    if (!start) {
                      throw new Error('Could not resolve starting address.');
                    }
                    setOriginCoords({ lat: start.lat, lng: start.lng });

                    const dirRes = await api.post('/location/directions', {
                      originLat: start.lat,
                      originLng: start.lng,
                      listingId: listing._id,
                    });
                    if (!dirRes.data?.road) {
                      setRouteData(null);
                      setRouteError(dirRes.data?.routingError || 'No driving route could be found.');
                    } else {
                      setRouteData(dirRes.data.road);
                    }
                  } catch (err) {
                    setRouteData(null);
                    setRouteError(
                      err.response?.data?.message || err.message || 'Unable to compute driving route.'
                    );
                  } finally {
                    setRouteLoading(false);
                  }
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  value={originAddress}
                  onChange={(e) => setOriginAddress(e.target.value)}
                  placeholder="Enter starting address (e.g. Sector 17, Chandigarh)..."
                  className="flex-1 px-3.5 py-2 rounded-[10px] border border-[#CBD5E1] bg-white text-xs text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
                />
                <button
                  type="button"
                  disabled={routeLoading}
                  onClick={() => {
                    if (!navigator.geolocation) {
                      setRouteError('Geolocation is not supported by your browser.');
                      return;
                    }
                    setRouteLoading(true);
                    setRouteError('');
                    navigator.geolocation.getCurrentPosition(
                      async (pos) => {
                        const start = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                        setOriginCoords(start);
                        setOriginAddress('My Current Location');
                        try {
                          const dirRes = await api.post('/location/directions', {
                            originLat: start.lat,
                            originLng: start.lng,
                            listingId: listing._id,
                          });
                          if (!dirRes.data?.road) {
                            setRouteData(null);
                            setRouteError(dirRes.data?.routingError || 'No driving route could be found.');
                          } else {
                            setRouteData(dirRes.data.road);
                          }
                        } catch (err) {
                          setRouteData(null);
                          setRouteError(
                            err.response?.data?.message || err.message || 'Unable to compute driving route.'
                          );
                        } finally {
                          setRouteLoading(false);
                        }
                      },
                      (geoErr) => {
                        setRouteLoading(false);
                        setRouteError(`Unable to retrieve your location: ${geoErr.message}`);
                      }
                    );
                  }}
                  className="px-3.5 py-2 rounded-[10px] border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-xs font-semibold text-[#0F172A] flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
                >
                  <Crosshair className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Current Location</span>
                </button>
                <button
                  type="submit"
                  disabled={routeLoading}
                  className="px-4 py-2 rounded-[10px] bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
                >
                  {routeLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Navigation className="w-3.5 h-3.5" />
                  )}
                  <span>{routeLoading ? 'Routing...' : 'Get Directions'}</span>
                </button>
              </form>

              {routeError && (
                <div className="p-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{routeError}</span>
                </div>
              )}

              {routeData && (
                <div className="bg-white rounded-xl border border-[#E2E8F0] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-4">
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8] block">
                          Driving Distance
                        </span>
                        <span className="font-mono text-sm font-bold text-[#0F172A]">
                          {routeData.roadDistanceKm} km
                        </span>
                      </div>
                      <div className="h-6 w-px bg-[#E2E8F0]" />
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8] block">
                          Est. Travel Time
                        </span>
                        <span className="font-mono text-sm font-bold text-[#2563EB]">
                          {routeData.durationText}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-[#475569]">
                      {routeData.description}
                    </span>
                  </div>

                  {Array.isArray(routeData.steps) && routeData.steps.length > 0 && (
                    <div className="pt-2 border-t border-[#F1F5F9] max-h-40 overflow-y-auto space-y-1.5">
                      {routeData.steps.map((step, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-3 text-[11px] text-[#475569]">
                          <span>
                            <strong className="font-mono text-[#0F172A] mr-1.5">{idx + 1}.</strong>
                            {step.instruction}
                          </span>
                          <span className="font-mono text-[#94A3B8] shrink-0">
                            {step.distanceMeters >= 1000
                              ? `${(step.distanceMeters / 1000).toFixed(1)} km`
                              : `${step.distanceMeters} m`}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className={`w-full ${routeData ? 'h-72 sm:h-80' : 'h-56'} rounded-2xl overflow-hidden border border-[#E2E8F0] transition-all`}>
              <LeafletMapComponent
                center={mapCenter}
                zoom={15}
                listings={[listing]}
                selectedListing={listing}
                userLocation={originCoords}
                activeRoute={routeData}
              />
            </div>
          </div>
        </div>

        {/* Right (4 cols): Sticky Booking Panel */}
        <div className="lg:col-span-4 sticky top-24">
          <div className="bg-white rounded-3xl border border-neutral-200/90 p-6 sm:p-7 shadow-[0_2px_12px_rgba(0,0,0,0.04)] space-y-5">
            {/* Hourly Rate */}
            <div className="flex items-baseline gap-1 border-b border-neutral-100 pb-4">
              <span className="text-2xl sm:text-3xl font-black text-neutral-900">
                ₹{hourlyRate}
              </span>
              <span className="text-xs sm:text-sm text-neutral-500 font-medium">
                / hour
              </span>
            </div>

            {/* Select Duration Section */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold tracking-tight text-neutral-900 uppercase">
                Select Duration
              </h4>

              {/* Date Input */}
              <div>
                <label className="block text-[11px] font-semibold text-neutral-500 mb-1">
                  Date
                </label>
                <div className="relative">
                  <input
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 text-xs sm:text-sm text-neutral-900 font-medium focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              {/* Start & End Time Dropdowns */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-500 mb-1">
                    Start Time
                  </label>
                  <select
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 font-medium focus:outline-none focus:border-black bg-white"
                  >
                    {TIME_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-neutral-500 mb-1">
                    End Time
                  </label>
                  <select
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 font-medium focus:outline-none focus:border-black bg-white"
                  >
                    {TIME_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Cost Summary */}
            <div className="border-t border-neutral-100 pt-4 space-y-2 text-xs">
              <h4 className="text-xs font-bold tracking-tight text-neutral-900 uppercase">
                Cost Summary
              </h4>

              <div className="flex items-center justify-between text-neutral-600">
                <span>Duration</span>
                <span className="font-semibold text-neutral-900">{durationHours} hours</span>
              </div>

              <div className="flex items-center justify-between text-neutral-600">
                <span>Rate</span>
                <span className="font-semibold text-neutral-900">₹{hourlyRate} / hour</span>
              </div>

              <div className="flex items-center justify-between text-sm font-bold text-neutral-900 pt-2 border-t border-neutral-100">
                <span>Total Amount</span>
                <span className="text-base font-black">₹{totalAmount}</span>
              </div>
            </div>

            {bookingError && (
              <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-xl">
                {bookingError}
              </p>
            )}

            {/* Book Now Button */}
            <button
              type="button"
              disabled={isSubmitting || durationHours <= 0}
              onClick={handleBookNow}
              className="w-full py-3 rounded-full bg-black text-white hover:bg-neutral-800 disabled:bg-neutral-300 font-semibold text-sm transition-all flex items-center justify-center gap-2 group shadow-sm"
            >
              <span>{isSubmitting ? 'Checking Availability...' : 'Book Now'}</span>
              <span className="transition-transform group-hover:translate-x-0.5">→</span>
            </button>

            {/* Trust Safe Booking Badge */}
            <div className="flex items-start gap-2.5 pt-1 text-[11px] text-neutral-500 leading-tight">
              <ShieldCheck className="w-4 h-4 text-neutral-800 shrink-0 mt-0.5" />
              <span>
                <strong>Safe & secure booking:</strong> Your payment is protected and only charged on confirmed booking.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ParkingSpaceDetailsPage;

