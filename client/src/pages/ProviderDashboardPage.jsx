import React, { useState, useEffect } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getListingCoverPhoto, resolvePhotoUrl, handleImageError } from '../utils/imageHelper';
import { formatDisplayTitle } from '../utils/textHelper';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import LocationPickerMap from '../components/LocationPickerMap';
import {
  Building2,
  Plus,
  Send,
  Trash2,
  Upload,
  CheckCircle2,
  Clock,
  Sparkles,
  Camera,
  FileText,
  DollarSign,
  AlertTriangle,
  Calendar,
  Layers,
  Shield,
  Eye,
  RefreshCw,
  User,
  Edit3,
  Phone,
  MapPin,
  AlertCircle,
  Coins,
  Check,
  X,
  ChevronRight,
  Search,
  Loader2,
  Car,
  ShieldCheck,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_DOC_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_DOC_SIZE = 10 * 1024 * 1024;

const DOCUMENT_TYPES = [
  { value: 'GOVERNMENT_ID', label: 'Government-Issued ID' },
  { value: 'ADDRESS_PROOF', label: 'Address Proof' },
  { value: 'BUSINESS_REGISTRATION', label: 'Business Registration' },
  { value: 'OTHER', label: 'Other Supporting Document' },
];

export const formatINR = (val) => {
  const num = typeof val === 'number' ? val : Number(val);
  if (isNaN(num) || num === null || num === undefined) {
    return '₹0';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

export const ProviderDashboardPage = () => {
  const { currentUser } = useAuth();
  const { success: toastSuccess, error: toastError } = useToast();

  // Outlet context for activeTab from ProviderLayout
  const outletContext = useOutletContext() || {};
  const [localTab, setLocalTab] = useState('dashboard');
  const activeTab = outletContext.activeTab || localTab;
  const setActiveTab = outletContext.setActiveTab || setLocalTab;

  const [providerProfile, setProviderProfile] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileForm, setProfileForm] = useState({
    businessName: '',
    phoneNumber: '',
    address: '',
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [listings, setListings] = useState([]);
  const [selectedListingId, setSelectedListingId] = useState('');
  const [documents, setDocuments] = useState([]);
  const [incomingBookings, setIncomingBookings] = useState([]);
  const [negotiations, setNegotiations] = useState([]);
  const [loading, setLoading] = useState(true);

  // Photo Upload State
  const [photoFiles, setPhotoFiles] = useState([]);
  const [photoLoading, setPhotoLoading] = useState(false);

  // Document Upload State
  const [docType, setDocType] = useState('GOVERNMENT_ID');
  const [docFile, setDocFile] = useState(null);
  const [replaceDocId, setReplaceDocId] = useState(null);
  const [docLoading, setDocLoading] = useState(false);

  // Gemini Smart Pricing State
  const [pricingSuggestion, setPricingSuggestion] = useState(null);
  const [pricingLoading, setPricingLoading] = useState(false);

  // Live Availability Toggle State (UI visual toggle for space cards)
  const [pausedSpaces, setPausedSpaces] = useState({});
  const handleToggleSpaceAvailability = (listingId, title) => {
    setPausedSpaces((prev) => {
      const nextPaused = !prev[listingId];
      toastSuccess(
        `${formatDisplayTitle(title || 'Parking Space')} is now ${nextPaused ? 'Paused' : 'Active'}.`
      );
      return { ...prev, [listingId]: nextPaused };
    });
  };

  // Create Listing State
  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    parkingType: 'COVERED_PARKING',
    vehicleTypes: ['CAR'],
    building: '',
    address: '',
    area: '',
    city: '',
    state: '',
    country: 'India',
    postalCode: '',
    latitude: '',
    longitude: '',
    resolvedAddress: '',
    totalSpots: 3,
    hourlyRate: 80,
    dailyRate: 500,
    facilities: ['CCTV', 'COVERED_PARKING'],
  });
  const [createLoading, setCreateLoading] = useState(false);
  const [addressSearchQuery, setAddressSearchQuery] = useState('');
  const [addressSuggestions, setAddressSuggestions] = useState([]);
  const [addressSearching, setAddressSearching] = useState(false);
  const [addressSearchError, setAddressSearchError] = useState('');

  // Booking Filter State
  const [bookingFilter, setBookingFilter] = useState('ALL');

  // Booking Rejection Modal State
  const [rejectBookingModalId, setRejectBookingModalId] = useState(null);
  const [rejectBookingReason, setRejectBookingReason] = useState('');

  // Negotiation Modal States
  const [counterModalNeg, setCounterModalNeg] = useState(null);
  const [counterPrice, setCounterPrice] = useState('');
  const [counterMessage, setCounterMessage] = useState('');
  const [rejectModalNeg, setRejectModalNeg] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadProviderData = async () => {
    setLoading(true);
    try {
      const [listingsRes, docsRes, profileRes, bookingsRes, negRes] = await Promise.all([
        api.get('/provider/listings').catch(() => ({ data: { listings: [] } })),
        api.get('/provider/documents').catch(() => ({ data: { documents: [] } })),
        api.get('/provider/profile').catch(() => ({ data: { profile: null } })),
        api.get('/provider/bookings').catch(() => ({ data: { bookings: [] } })),
        api.get('/negotiations/incoming').catch(() => ({ data: { negotiations: [] } })),
      ]);

      const fetchedListings = listingsRes.data.listings || [];
      setListings(fetchedListings);
      if (fetchedListings.length > 0 && !selectedListingId) {
        setSelectedListingId(fetchedListings[0]._id);
      }
      setDocuments(docsRes.data.documents || []);
      const loadedProfile = profileRes.data.profile || null;
      setProviderProfile(loadedProfile);
      if (loadedProfile) {
        setProfileForm({
          businessName: loadedProfile.businessName || '',
          phoneNumber: loadedProfile.phoneNumber || '',
          address: loadedProfile.address || '',
        });
      }
      setIncomingBookings(bookingsRes.data.bookings || []);
      setNegotiations(negRes.data.negotiations || []);
    } catch (err) {
      console.warn('Unable to load provider studio data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProviderData();
  }, []);

  const selectedListing = listings.find((l) => l._id === selectedListingId) || null;

  // Photo Management
  const handlePhotoFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    for (const f of files) {
      if (!ALLOWED_IMAGE_TYPES.includes(f.type)) {
        toastError(`Unsupported image type "${f.name}". Use JPEG, PNG, or WebP.`);
        return;
      }
      if (f.size > MAX_IMAGE_SIZE) {
        toastError(`File "${f.name}" exceeds the 5MB photo size limit.`);
        return;
      }
    }
    setPhotoFiles(files);
  };

  const handleUploadPhotos = async (e) => {
    e.preventDefault();
    if (!selectedListingId || photoFiles.length === 0) return;

    setPhotoLoading(true);
    try {
      const formData = new FormData();
      photoFiles.forEach((file) => formData.append('photos', file));

      const res = await api.post(`/provider/listings/${selectedListingId}/photos`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setListings((prev) =>
        prev.map((l) => (l._id === selectedListingId ? { ...l, photos: res.data.photos } : l))
      );
      setPhotoFiles([]);
      toastSuccess(res.data.message || 'Photos uploaded successfully.');
    } catch (err) {
      toastError(err.customMessage || 'Failed to upload listing photos.');
    } finally {
      setPhotoLoading(false);
    }
  };

  const handleDeletePhoto = async (photoId) => {
    if (!selectedListingId) return;
    setPhotoLoading(true);
    try {
      const res = await api.delete(`/provider/listings/${selectedListingId}/photos/${photoId}`);
      setListings((prev) =>
        prev.map((l) => (l._id === selectedListingId ? { ...l, photos: res.data.photos } : l))
      );
      toastSuccess('Photo removed.');
    } catch (err) {
      toastError(err.customMessage || 'Failed to delete photo.');
    } finally {
      setPhotoLoading(false);
    }
  };

  const handleSetPrimaryPhoto = async (photoId) => {
    if (!selectedListingId) return;
    setPhotoLoading(true);
    try {
      const res = await api.patch(`/provider/listings/${selectedListingId}/photos/${photoId}/primary`);
      setListings((prev) =>
        prev.map((l) => (l._id === selectedListingId ? { ...l, photos: res.data.photos } : l))
      );
      toastSuccess('Cover photo updated.');
    } catch (err) {
      toastError(err.customMessage || 'Failed to update cover photo.');
    } finally {
      setPhotoLoading(false);
    }
  };

  // Submit Listing for Review
  const handleSubmitListingForReview = async (listingId) => {
    try {
      const res = await api.post(`/provider/listings/${listingId}/submit`);
      setListings((prev) =>
        prev.map((l) => (l._id === listingId ? { ...l, status: 'PENDING_REVIEW' } : l))
      );
      toastSuccess('Listing submitted for administrative approval!');
    } catch (err) {
      toastError(err.customMessage || 'Failed to submit listing.');
    }
  };

  // Delete Draft Listing
  const handleDeleteListing = async (listingId) => {
    if (!window.confirm('Are you sure you want to delete this listing?')) return;
    try {
      await api.delete(`/provider/listings/${listingId}`);
      setListings((prev) => prev.filter((l) => l._id !== listingId));
      if (selectedListingId === listingId) {
        setSelectedListingId(listings.find((l) => l._id !== listingId)?._id || '');
      }
      toastSuccess('Listing deleted.');
    } catch (err) {
      toastError(err.customMessage || 'Failed to delete listing.');
    }
  };

  // Nominatim Address Search for Provider Listing Creation
  const handleSearchAddressSuggestions = async (customQuery) => {
    const combinedFromFields = [
      createForm.building,
      createForm.address,
      createForm.area,
      createForm.city,
      createForm.state,
      createForm.postalCode,
      createForm.country,
    ]
      .filter((v) => v && v.trim().length > 0)
      .join(', ');

    const queryToUse = (customQuery !== undefined ? customQuery : addressSearchQuery).trim() || combinedFromFields;

    if (queryToUse.length < 3) {
      setAddressSearchError('Please enter at least 3 characters of the address or city to search.');
      return;
    }

    setAddressSearching(true);
    setAddressSearchError('');
    try {
      const res = await api.get(`/location/search?q=${encodeURIComponent(queryToUse)}&limit=5`);
      const suggestions = res.data?.suggestions || [];
      setAddressSuggestions(suggestions);
      if (suggestions.length === 0) {
        setAddressSearchError('No matching locations found. Try a broader street, area, or city name.');
      }
    } catch (err) {
      setAddressSearchError(
        err.response?.data?.message || 'Unable to search address right now. You can also place the pin directly on the map.'
      );
    } finally {
      setAddressSearching(false);
    }
  };

  const handleSelectAddressSuggestion = (suggestion) => {
    const comp = suggestion.addressComponents || {};
    setCreateForm((prev) => ({
      ...prev,
      building: prev.building || comp.building || '',
      address: prev.address || comp.street || suggestion.formattedAddress.split(',')[0] || '',
      area: prev.area || comp.area || '',
      city: comp.city || prev.city,
      state: comp.state || prev.state,
      postalCode: comp.postalCode || prev.postalCode,
      country: comp.country || prev.country || 'India',
      latitude: suggestion.location.lat,
      longitude: suggestion.location.lng,
      resolvedAddress: suggestion.formattedAddress,
    }));
    setAddressSuggestions([]);
    setAddressSearchError('');
  };

  // Create Listing Submit
  const handleCreateListingSubmit = async (e) => {
    e.preventDefault();

    const latNum = Number(createForm.latitude);
    const lngNum = Number(createForm.longitude);
    if (
      createForm.latitude === '' ||
      createForm.longitude === '' ||
      Number.isNaN(latNum) ||
      Number.isNaN(lngNum) ||
      latNum < -90 ||
      latNum > 90 ||
      lngNum < -180 ||
      lngNum > 180
    ) {
      toastError('Please locate and confirm your exact parking spot on the map before submitting.');
      return;
    }

    const fullStreetAddress = [createForm.building, createForm.address, createForm.area]
      .map((s) => (s || '').trim())
      .filter(Boolean)
      .join(', ');

    if (!fullStreetAddress) {
      toastError('Please provide the street or locality address.');
      return;
    }

    setCreateLoading(true);
    try {
      const payload = {
        title: createForm.title.trim(),
        description: createForm.description.trim(),
        parkingType: createForm.parkingType,
        vehicleTypes: createForm.vehicleTypes,
        address: fullStreetAddress,
        city: createForm.city.trim(),
        state: createForm.state.trim(),
        country: createForm.country.trim(),
        postalCode: createForm.postalCode.trim(),
        location: {
          type: 'Point',
          coordinates: [lngNum, latNum],
        },
        totalSpots: Number(createForm.totalSpots),
        availableSpots: Number(createForm.totalSpots),
        hourlyRate: Number(createForm.hourlyRate),
        dailyRate: createForm.dailyRate ? Number(createForm.dailyRate) : undefined,
        facilities: createForm.facilities,
      };

      const res = await api.post('/provider/listings', payload);
      const newListing = res.data.listing;
      setListings((prev) => [newListing, ...prev]);
      setSelectedListingId(newListing._id);
      setActiveTab('listings');
      toastSuccess('New parking space created in DRAFT state!');
    } catch (err) {
      toastError(err.customMessage || 'Failed to create listing.');
    } finally {
      setCreateLoading(false);
    }
  };

  // Verification Documents
  const handleUploadOrReplaceDocument = async (e) => {
    e.preventDefault();
    if (!docFile) return;

    setDocLoading(true);
    try {
      const formData = new FormData();
      formData.append('document', docFile);

      if (replaceDocId) {
        const res = await api.put(`/provider/documents/${replaceDocId}/replace`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setDocuments((prev) => prev.map((d) => (d._id === replaceDocId ? res.data.document : d)));
        setReplaceDocId(null);
        toastSuccess('Document replaced and resubmitted for admin review.');
      } else {
        formData.append('documentType', docType);
        const res = await api.post('/provider/documents', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setDocuments((prev) => [res.data.document, ...prev]);
        toastSuccess('Verification document uploaded securely.');
      }
      setDocFile(null);
    } catch (err) {
      toastError(err.customMessage || 'Document upload failed.');
    } finally {
      setDocLoading(false);
    }
  };

  const handleViewOwnDocument = async (docId) => {
    try {
      const res = await api.get(`/provider/documents/${docId}/access`);
      if (res.data.signedUrl) {
        window.open(res.data.signedUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      toastError(err.customMessage || 'Unable to generate signed access URL.');
    }
  };

  // Provider Profile Save / Update
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profileForm.phoneNumber || profileForm.phoneNumber.trim().length < 7) {
      toastError('Phone number must be at least 7 characters long.');
      return;
    }
    if (!profileForm.address || profileForm.address.trim().length < 5) {
      toastError('Address must be at least 5 characters long.');
      return;
    }

    setProfileLoading(true);
    try {
      let res;
      if (providerProfile) {
        res = await api.put('/provider/profile', {
          businessName: profileForm.businessName.trim(),
          phoneNumber: profileForm.phoneNumber.trim(),
          address: profileForm.address.trim(),
        });
        toastSuccess('Host profile updated successfully!');
      } else {
        res = await api.post('/provider/profile', {
          businessName: profileForm.businessName.trim(),
          phoneNumber: profileForm.phoneNumber.trim(),
          address: profileForm.address.trim(),
        });
        toastSuccess('Host profile created successfully!');
      }
      setProviderProfile(res.data.profile);
      setShowProfileModal(false);
    } catch (err) {
      toastError(err.customMessage || 'Failed to save provider profile.');
    } finally {
      setProfileLoading(false);
    }
  };

  // Gemini Smart Pricing
  const handleGetPriceSuggestion = async (listingId) => {
    if (!listingId) return;
    setPricingLoading(true);
    try {
      const res = await api.post('/provider/listings/ai-price-suggestion', { listingId });
      setPricingSuggestion(res.data.suggestion);
      toastSuccess('Market pricing suggestion generated.');
    } catch (err) {
      toastError(err.customMessage || 'Failed to get AI price recommendation.');
    } finally {
      setPricingLoading(false);
    }
  };

  const handleApplySuggestedPrices = async (listingId) => {
    if (!listingId || !pricingSuggestion) return;
    const targetListing = listings.find((l) => l._id === listingId);
    if (!targetListing) return;

    setPricingLoading(true);
    try {
      const updatePayload = {
        title: targetListing.title,
        description: targetListing.description,
        parkingType: targetListing.parkingType,
        vehicleTypes: targetListing.vehicleTypes,
        address: targetListing.address,
        city: targetListing.city,
        state: targetListing.state,
        country: targetListing.country,
        postalCode: targetListing.postalCode,
        location: targetListing.location,
        totalSpots: targetListing.totalSpots,
        facilities: targetListing.facilities,
        operatingHours: targetListing.operatingHours,
        hourlyRate: Number(pricingSuggestion.suggestedHourlyRate),
        dailyRate: pricingSuggestion.suggestedDailyRate ? Number(pricingSuggestion.suggestedDailyRate) : undefined,
      };

      const res = await api.put(`/provider/listings/${listingId}`, updatePayload);
      setListings((prev) =>
        prev.map((l) => (l._id === listingId ? { ...l, ...res.data.listing } : l))
      );
      toastSuccess('Suggested rates applied to your listing!');
      setPricingSuggestion(null);
    } catch (err) {
      toastError(err.customMessage || 'Failed to apply suggested rates.');
    } finally {
      setPricingLoading(false);
    }
  };

  // Booking Actions
  const handleAcceptBooking = async (bookingId) => {
    try {
      await api.patch(`/provider/bookings/${bookingId}/accept`);
      toastSuccess('Booking request accepted!');
      loadProviderData();
    } catch (err) {
      toastError(err.customMessage || 'Failed to accept booking.');
    }
  };

  const handleRejectBooking = async () => {
    if (!rejectBookingModalId || !rejectBookingReason.trim()) return;
    try {
      await api.patch(`/provider/bookings/${rejectBookingModalId}/reject`, {
        reason: rejectBookingReason.trim(),
      });
      toastSuccess('Booking rejected.');
      setRejectBookingModalId(null);
      setRejectBookingReason('');
      loadProviderData();
    } catch (err) {
      toastError(err.customMessage || 'Failed to reject booking.');
    }
  };

  // Negotiation Handlers
  const handleAcceptOffer = async (negId) => {
    try {
      await api.post(`/negotiations/${negId}/accept`, { message: 'Offer accepted by host.' });
      toastSuccess('Price offer accepted!');
      loadProviderData();
    } catch (err) {
      toastError(err.customMessage || 'Failed to accept offer.');
    }
  };

  const handleSubmitCounter = async (e) => {
    e.preventDefault();
    if (!counterModalNeg) return;
    try {
      await api.post(`/negotiations/${counterModalNeg._id}/counter`, {
        proposedHourlyRate: Number(counterPrice),
        message: counterMessage.trim() || undefined,
      });
      toastSuccess('Counteroffer sent to driver!');
      setCounterModalNeg(null);
      loadProviderData();
    } catch (err) {
      toastError(err.customMessage || 'Failed to send counteroffer.');
    }
  };

  const handleSubmitRejectNeg = async (e) => {
    e.preventDefault();
    if (!rejectModalNeg) return;
    try {
      await api.post(`/negotiations/${rejectModalNeg._id}/reject`, {
        reason: rejectReason.trim(),
      });
      toastSuccess('Offer declined.');
      setRejectModalNeg(null);
      loadProviderData();
    } catch (err) {
      toastError(err.customMessage || 'Failed to reject offer.');
    }
  };

  // Metrics Calculations
  const approvedListings = listings.filter((l) => l.status === 'APPROVED');
  const pendingReviewListings = listings.filter((l) => l.status === 'PENDING_REVIEW');
  const activeBookingsCount = incomingBookings.filter(
    (b) => b.status === 'CONFIRMED' || b.status === 'REQUESTED'
  ).length;

  const totalEarnings = incomingBookings
    .filter((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED')
    .reduce((acc, curr) => acc + (curr.totalPrice ?? curr.totalAmount ?? 0), 0);

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const monthlyEarnings = incomingBookings
    .filter((b) => {
      if (b.status !== 'CONFIRMED' && b.status !== 'COMPLETED') return false;
      const bDate = new Date(b.completedAt || b.endTime || b.createdAt);
      return bDate.getMonth() === currentMonth && bDate.getFullYear() === currentYear;
    })
    .reduce((acc, curr) => acc + (curr.totalPrice ?? curr.totalAmount ?? 0), 0);

  const completedBookings = incomingBookings.filter((b) => b.status === 'COMPLETED');
  const upcomingBookings = incomingBookings.filter(
    (b) => b.status === 'CONFIRMED' || b.status === 'REQUESTED'
  );
  const cancelledBookings = incomingBookings.filter(
    (b) => b.status === 'CANCELLED' || b.status === 'REJECTED'
  );

  const filteredBookings = incomingBookings.filter((b) => {
    if (bookingFilter === 'UPCOMING') return b.status === 'CONFIRMED' || b.status === 'REQUESTED';
    if (bookingFilter === 'COMPLETED') return b.status === 'COMPLETED';
    if (bookingFilter === 'CANCELLED') return b.status === 'CANCELLED' || b.status === 'REJECTED';
    return true;
  });

  const hostDisplayName =
    providerProfile?.businessName || currentUser?.name || 'Parking Space Owner';

  if (loading) {
    return (
      <div className="py-8 sm:py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-2 animate-pulse">
          <div className="h-3 w-24 bg-neutral-200 rounded" />
          <div className="h-8 w-64 bg-neutral-200 rounded-lg" />
          <div className="h-4 w-96 max-w-full bg-neutral-100 rounded" />
        </div>
        <LoadingSkeleton count={3} type="card" />
        <LoadingSkeleton count={4} type="table" />
      </div>
    );
  }

  return (
    <div className="py-6 sm:py-8 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6 select-none">
      {/* =========================================================================
          TAB 1: OWNER DASHBOARD (Overview - Upgraded DriveNPark Design System)
      ========================================================================= */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* 1. Welcome & Quick-Action Header Card */}
          <section className="bg-[#FFFFFF] rounded-[16px] border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-2 min-w-0">
              <span
                className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] text-[10px] font-semibold tracking-[0.12em] uppercase"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                PROVIDER // HOST CONSOLE
              </span>
              <h1
                className="text-2xl sm:text-[28px] font-extrabold text-[#0F172A] tracking-[-0.02em] leading-tight"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                Welcome back, {formatDisplayTitle(hostDisplayName)}.
              </h1>
              <p className="text-xs sm:text-sm text-[#475569] max-w-xl">
                Manage your parking spaces, track earnings, and review driver requests.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('add')}
                className="px-4 py-2.5 rounded-[10px] bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-xs sm:text-[13px] flex items-center gap-2 transition-colors shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>List a Space</span>
              </button>
              <button
                type="button"
                onClick={loadProviderData}
                className="p-2.5 rounded-[10px] border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                title="Refresh Data"
                aria-label="Refresh Data"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </section>

          {/* Host Profile Notice if incomplete */}
          {!providerProfile && (
            <div className="p-5 rounded-[16px] bg-[#EFF6FF]/60 border border-[#BFDBFE] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-[10px] bg-[#2563EB] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <AlertCircle className="w-4 h-4" />
                </div>
                <div>
                  <h3
                    className="text-sm font-bold text-[#0F172A]"
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  >
                    Host Profile Incomplete
                  </h3>
                  <p className="text-xs text-[#475569] mt-0.5 max-w-xl">
                    Add your business/contact details to unlock compliance document verification and receive driver payments directly.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowProfileModal(true)}
                className="px-4 py-2 rounded-[10px] bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-xs whitespace-nowrap transition-colors"
              >
                Complete Profile
              </button>
            </div>
          )}

          {/* 2. 3-Column KPI Stat Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* 01 // TOTAL LISTINGS */}
            <div className="bg-[#FFFFFF] rounded-[16px] border border-[#E2E8F0] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span
                  className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  01 // TOTAL LISTINGS
                </span>
                <div className="w-9 h-9 rounded-[10px] bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                  <Layers className="w-4 h-4" />
                </div>
              </div>
              <div
                className="text-3xl font-extrabold text-[#0F172A] tabular-nums tracking-[-0.02em]"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                {listings.length}
              </div>
              <div className="flex items-center gap-2 text-xs text-[#475569] tabular-nums">
                <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" />
                <span>
                  {approvedListings.length} approved • {pendingReviewListings.length} pending review
                </span>
              </div>
            </div>

            {/* 02 // ACTIVE BOOKINGS */}
            <div className="bg-[#FFFFFF] rounded-[16px] border border-[#E2E8F0] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span
                  className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  02 // ACTIVE BOOKINGS
                </span>
                <div className="w-9 h-9 rounded-[10px] bg-[#FFFBEB] text-[#F59E0B] flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
              </div>
              <div
                className="text-3xl font-extrabold text-[#0F172A] tabular-nums tracking-[-0.02em]"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                {activeBookingsCount}
              </div>
              <p className="text-xs text-[#475569]">
                Confirmed reservations & pending requests
              </p>
            </div>

            {/* 03 // TOTAL EARNINGS */}
            <div className="bg-[#FFFFFF] rounded-[16px] border border-[#E2E8F0] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span
                  className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  03 // TOTAL EARNINGS
                </span>
                <div className="w-9 h-9 rounded-[10px] bg-[#ECFDF5] text-[#10B981] flex items-center justify-center">
                  <Coins className="w-4 h-4" />
                </div>
              </div>
              <div
                className="text-3xl font-extrabold text-[#0F172A] tabular-nums tracking-[-0.02em]"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                {formatINR(totalEarnings)}
              </div>
              <p className="text-xs text-[#475569] tabular-nums">
                From {completedBookings.length} completed trips
              </p>
            </div>
          </div>

          {/* 3. Your Parking Spaces Strip (Visual Listing Cards) */}
          {listings.length > 0 && (
            <section className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h2
                  className="text-base sm:text-lg font-bold text-[#0F172A] tracking-[-0.02em]"
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                >
                  Your Parking Spaces
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('listings')}
                  className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] flex items-center gap-1 transition-colors"
                >
                  <span>Manage All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {listings.slice(0, 3).map((l) => {
                  const coverPhoto = getListingCoverPhoto(l, null);
                  const isPaused = Boolean(pausedSpaces[l._id]);
                  return (
                    <div
                      key={l._id}
                      className="bg-[#FFFFFF] rounded-[16px] border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden flex flex-col justify-between transition-all hover:border-[#CBD5E1]"
                    >
                      {/* Thumbnail / Preview */}
                      <div className="relative h-36 bg-[#F1F5F9] border-b border-[#E2E8F0] overflow-hidden">
                        {coverPhoto ? (
                          <img
                            src={coverPhoto}
                            alt={l.title}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-[#94A3B8] gap-1.5">
                            <MapPin className="w-5 h-5" />
                            <span className="text-[11px] font-medium">
                              {l.city || 'Space Preview'}
                            </span>
                          </div>
                        )}
                        <span
                          className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-white/95 backdrop-blur-xs border border-[#E2E8F0] text-[#0F172A] text-xs font-semibold tabular-nums shadow-xs"
                          style={{ fontFamily: "'JetBrains Mono', monospace" }}
                        >
                          {formatINR(l.hourlyRate)}/hr
                        </span>
                      </div>

                      {/* Card Body & Live Availability Toggle */}
                      <div className="p-4 space-y-3">
                        <div>
                          <h3
                            className="text-sm font-bold text-[#0F172A] truncate"
                            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                          >
                            {formatDisplayTitle(l.title)}
                          </h3>
                          <p className="text-xs text-[#475569] truncate mt-0.5">
                            {l.city || l.address}
                          </p>
                        </div>

                        <div className="pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between">
                          <span
                            className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${
                              isPaused ? 'text-[#94A3B8]' : 'text-[#065F46]'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isPaused ? 'bg-[#94A3B8]' : 'bg-[#10B981]'
                              }`}
                            />
                            {isPaused ? 'Paused' : 'Active'}
                          </span>

                          <button
                            type="button"
                            role="switch"
                            aria-checked={!isPaused}
                            onClick={() => handleToggleSpaceAvailability(l._id, l.title)}
                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                              isPaused ? 'bg-[#CBD5E1]' : 'bg-[#10B981]'
                            }`}
                            aria-label={`Toggle availability for ${l.title}`}
                          >
                            <span
                              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out ${
                                isPaused ? 'translate-x-0' : 'translate-x-4'
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 4. Recent Bookings Card */}
          <section className="bg-[#FFFFFF] rounded-[16px] border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-[#F1F5F9] flex items-center justify-between">
              <h2
                className="text-base sm:text-lg font-bold text-[#0F172A] tracking-[-0.02em]"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                Recent Bookings
              </h2>
              {incomingBookings.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('bookings')}
                  className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] flex items-center gap-1 transition-colors"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {incomingBookings.length === 0 ? (
              <div className="p-12 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center mx-auto text-[#94A3B8]">
                  <Car className="w-6 h-6 stroke-[1.5]" />
                </div>
                <div className="space-y-1">
                  <h3
                    className="text-base font-bold text-[#0F172A]"
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  >
                    No bookings yet
                  </h3>
                  <p className="text-xs text-[#475569] max-w-sm mx-auto">
                    You haven't received any parking reservations yet. Once drivers book your spaces, they will appear here.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('listings')}
                  className="px-4 py-2 rounded-[10px] bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors"
                >
                  Manage My Listings
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#F1F5F9]">
                {incomingBookings.slice(0, 5).map((b) => (
                  <div
                    key={b._id}
                    className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-9 h-9 rounded-[10px] bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
                        <Car className="w-4 h-4" />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span
                            className="font-bold text-sm text-[#0F172A] truncate"
                            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                          >
                            {formatDisplayTitle(b.listing?.title || 'Parking Space')}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide ${
                              b.status === 'CONFIRMED' || b.status === 'COMPLETED'
                                ? 'bg-[#ECFDF5] text-[#065F46]'
                                : b.status === 'CANCELLED' || b.status === 'REJECTED'
                                ? 'bg-red-50 text-red-700'
                                : 'bg-[#FFFBEB] text-amber-800'
                            }`}
                          >
                            {b.status}
                          </span>
                        </div>
                        <div
                          className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#475569] tabular-nums"
                          style={{ fontFamily: "'JetBrains Mono', monospace" }}
                        >
                          <span>Driver: {b.finder?.name || 'Driver'}</span>
                          <span className="text-[#CBD5E1]">•</span>
                          <span>
                            {new Date(b.startTime).toLocaleDateString([], {
                              weekday: 'short',
                              day: 'numeric',
                              month: 'short',
                            })}
                          </span>
                          <span className="text-[#CBD5E1]">•</span>
                          <span>
                            {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}–
                            {new Date(b.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 self-end sm:self-center shrink-0">
                      <div className="text-right tabular-nums">
                        <div
                          className="text-base font-bold text-[#0F172A]"
                          style={{ fontFamily: "'JetBrains Mono', monospace" }}
                        >
                          {formatINR(b.totalPrice ?? b.totalAmount)}
                        </div>
                        <span className="text-[11px] font-medium text-[#94A3B8] block">
                          {b.spotsRequested} spot(s)
                        </span>
                      </div>

                      {b.status === 'REQUESTED' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleAcceptBooking(b._id)}
                            className="px-3 py-1.5 rounded-[10px] bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectBookingModalId(b._id)}
                            className="px-3 py-1.5 rounded-[10px] border border-[#E2E8F0] text-[#475569] text-xs font-semibold hover:bg-[#F8FAFC] transition-colors"
                          >
                            Decline
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 5. Bottom 2-Column Feature Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Left — AI Market Price Advisor */}
            <div
              className="relative overflow-hidden rounded-[16px] p-6 sm:p-7 text-white flex flex-col justify-between gap-6 border border-[#1E293B]"
              style={{
                background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
              }}
            >
              {/* Subtle Cobalt/Amber Glow */}
              <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[#2563EB]/20 blur-2xl pointer-events-none" />
              <div className="absolute -bottom-16 -left-16 w-40 h-40 rounded-full bg-[#F59E0B]/15 blur-2xl pointer-events-none" />

              <div className="space-y-3 relative z-10">
                <div className="flex items-center justify-between">
                  <span
                    className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#94A3B8]"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    01 // GEMINI AI
                  </span>
                  <div className="w-9 h-9 rounded-[10px] bg-white/10 border border-white/15 flex items-center justify-center text-[#F59E0B]">
                    <Sparkles className="w-4 h-4" />
                  </div>
                </div>
                <h3
                  className="text-lg sm:text-xl font-bold text-white tracking-[-0.02em]"
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                >
                  AI Market Price Advisor
                </h3>
                <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
                  Utilize Gemini AI intelligence to analyze nearby demand, competitor pricing, and optimize your hourly and daily earnings.
                </p>
              </div>
              <div className="relative z-10">
                <button
                  type="button"
                  onClick={() => setActiveTab('listings')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-white text-[#0F172A] text-xs font-semibold hover:bg-[#F1F5F9] transition-colors"
                >
                  <span>Inspect Listings Advisor</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Right — Compliance & Verification */}
            <div className="bg-[#FFFFFF] rounded-[16px] border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span
                    className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#94A3B8]"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    02 // COMPLIANCE
                  </span>
                  <span
                    className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#ECFDF5] text-[#065F46]"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    3X MORE BOOKINGS
                  </span>
                </div>
                <h3
                  className="text-lg sm:text-xl font-bold text-[#0F172A] tracking-[-0.02em]"
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                >
                  Compliance & Verification
                </h3>
                <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                  Verified hosts earn 3x more bookings. Submit government-issued ID and address documentation to receive verified host status.
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => setActiveTab('verification')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold transition-colors"
                >
                  <span>Manage Verification Docs</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: LIST A PARKING SPACE (Sheet 16)
      ========================================================================= */}
      {activeTab === 'add' && (
        <div className="space-y-6 max-w-4xl">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              — LIST A SPACE
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
              List a Parking Space
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500">
              Add details about your parking space to start receiving bookings.
            </p>
          </div>

          <form
            onSubmit={handleCreateListingSubmit}
            className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 space-y-6"
          >
            {/* Space Title & Description */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-neutral-900 border-b border-neutral-100 pb-2">
                1. Basic Details
              </h3>
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">
                  Listing Title *
                </label>
                <input
                  type="text"
                  required
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                  placeholder="e.g. Secured CCTV Garage Slot near Metro Station"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">
                  Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  placeholder="Provide instructions on access, entry gate, landmarks, and parking tips..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Parking Type *
                  </label>
                  <select
                    value={createForm.parkingType}
                    onChange={(e) => setCreateForm({ ...createForm, parkingType: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
                  >
                    <option value="COVERED_PARKING">Covered Parking</option>
                    <option value="OPEN_DRIVEWAY">Open Driveway</option>
                    <option value="GARAGE">Private Garage</option>
                    <option value="UNDERGROUND">Underground Basement</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Total Spots *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={createForm.totalSpots}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, totalSpots: parseInt(e.target.value, 10) || 1 })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
                  />
                  <span className="text-[10px] text-neutral-400 mt-0.5 block">
                    Available spots will initialize automatically to this count.
                  </span>
                </div>
              </div>
            </div>

            {/* Address & Exact Map Location */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-[#0F172A] border-b border-[#E2E8F0] pb-2">
                2. Address &amp; Exact Map Location
              </h3>

              {/* Detailed Address Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Building / House No.
                  </label>
                  <input
                    type="text"
                    value={createForm.building}
                    onChange={(e) => setCreateForm({ ...createForm, building: e.target.value })}
                    placeholder="e.g. Plot 42 / Flat 402"
                    className="w-full px-3 py-2 rounded-[10px] border border-[#CBD5E1] text-xs text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Street / Locality *
                  </label>
                  <input
                    type="text"
                    required
                    value={createForm.address}
                    onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })}
                    placeholder="e.g. Madhya Marg, Sector 17"
                    className="w-full px-3 py-2 rounded-[10px] border border-[#CBD5E1] text-xs text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Area / Sector
                  </label>
                  <input
                    type="text"
                    value={createForm.area}
                    onChange={(e) => setCreateForm({ ...createForm, area: e.target.value })}
                    placeholder="e.g. Sector 17C"
                    className="w-full px-3 py-2 rounded-[10px] border border-[#CBD5E1] text-xs text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={createForm.city}
                    onChange={(e) => setCreateForm({ ...createForm, city: e.target.value })}
                    placeholder="e.g. Chandigarh"
                    className="w-full px-3 py-2 rounded-[10px] border border-[#CBD5E1] text-xs text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">State *</label>
                  <input
                    type="text"
                    required
                    value={createForm.state}
                    onChange={(e) => setCreateForm({ ...createForm, state: e.target.value })}
                    placeholder="e.g. Chandigarh"
                    className="w-full px-3 py-2 rounded-[10px] border border-[#CBD5E1] text-xs text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">PIN Code *</label>
                  <input
                    type="text"
                    required
                    value={createForm.postalCode}
                    onChange={(e) => setCreateForm({ ...createForm, postalCode: e.target.value })}
                    placeholder="e.g. 160017"
                    className="w-full px-3 py-2 rounded-[10px] border border-[#CBD5E1] text-xs text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">Country *</label>
                  <input
                    type="text"
                    required
                    value={createForm.country}
                    onChange={(e) => setCreateForm({ ...createForm, country: e.target.value })}
                    className="w-full px-3 py-2 rounded-[10px] border border-[#CBD5E1] text-xs text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>

              {/* Nominatim Address Search Bar */}
              <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1 flex items-center bg-white border border-[#CBD5E1] rounded-[10px] px-3 py-2">
                    <Search className="w-3.5 h-3.5 text-[#94A3B8] mr-2 shrink-0" />
                    <input
                      type="text"
                      value={addressSearchQuery}
                      onChange={(e) => setAddressSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSearchAddressSuggestions();
                        }
                      }}
                      placeholder="Search address on OpenStreetMap or leave blank to search fields above..."
                      className="w-full text-xs text-[#0F172A] placeholder-[#94A3B8] focus:outline-none bg-transparent"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={addressSearching}
                    onClick={() => handleSearchAddressSuggestions()}
                    className="px-4 py-2 rounded-[10px] bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
                  >
                    {addressSearching ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <MapPin className="w-3.5 h-3.5" />
                    )}
                    <span>{addressSearching ? 'Searching...' : 'Locate on Map'}</span>
                  </button>
                </div>

                {addressSearchError && (
                  <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3 py-2">
                    {addressSearchError}
                  </p>
                )}

                {addressSuggestions.length > 0 && (
                  <div className="bg-white rounded-xl border border-[#E2E8F0] divide-y divide-[#F1F5F9] max-h-48 overflow-y-auto">
                    {addressSuggestions.map((item, idx) => (
                      <button
                        key={item.placeId || idx}
                        type="button"
                        onClick={() => handleSelectAddressSuggestion(item)}
                        className="w-full text-left px-3 py-2.5 text-xs text-[#0F172A] hover:bg-[#EFF6FF] transition-colors flex items-start gap-2"
                      >
                        <MapPin className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{item.formattedAddress}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Interactive Leaflet Location Picker */}
              <LocationPickerMap
                latitude={createForm.latitude}
                longitude={createForm.longitude}
                resolvedAddress={createForm.resolvedAddress}
                onLocationChange={({ lat, lng, formattedAddress, addressComponents }) => {
                  setCreateForm((prev) => ({
                    ...prev,
                    latitude: lat,
                    longitude: lng,
                    resolvedAddress: formattedAddress !== undefined ? formattedAddress : prev.resolvedAddress,
                    city: prev.city || addressComponents?.city || '',
                    state: prev.state || addressComponents?.state || '',
                    postalCode: prev.postalCode || addressComponents?.postalCode || '',
                    country: prev.country || addressComponents?.country || 'India',
                  }));
                }}
              />
            </div>

            {/* Rates & Facilities */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-neutral-900 border-b border-neutral-100 pb-2">
                3. Pricing & Amenities
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Hourly Rate (₹) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={createForm.hourlyRate}
                    onChange={(e) => setCreateForm({ ...createForm, hourlyRate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Daily Rate (₹, Optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={createForm.dailyRate}
                    onChange={(e) => setCreateForm({ ...createForm, dailyRate: e.target.value })}
                    placeholder="e.g. 500"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-2">Facilities</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {['CCTV', 'COVERED_PARKING', '24_7_ACCESS', 'SECURITY_GUARD', 'EV_CHARGING'].map(
                    (fac) => {
                      const isChecked = createForm.facilities.includes(fac);
                      return (
                        <label
                          key={fac}
                          className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer transition ${
                            isChecked
                              ? 'bg-neutral-900 text-white border-neutral-900 font-semibold'
                              : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setCreateForm({
                                  ...createForm,
                                  facilities: [...createForm.facilities, fac],
                                });
                              } else {
                                setCreateForm({
                                  ...createForm,
                                  facilities: createForm.facilities.filter((f) => f !== fac),
                                });
                              }
                            }}
                            className="hidden"
                          />
                          <span>{fac.replace(/_/g, ' ')}</span>
                        </label>
                      );
                    }
                  )}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-neutral-100">
              <button
                type="button"
                onClick={() => setActiveTab('listings')}
                className="px-5 py-2.5 rounded-xl border border-neutral-200 text-neutral-700 text-xs font-semibold hover:bg-neutral-50 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createLoading}
                className="px-6 py-2.5 rounded-xl bg-black text-white text-xs font-semibold hover:bg-neutral-800 disabled:opacity-50 transition shadow-sm"
              >
                {createLoading ? 'Creating Listing...' : 'Publish Space in Draft'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================================
          TAB 3: MY LISTINGS (Sheet 17)
      ========================================================================= */}
      {activeTab === 'listings' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                — MY LISTINGS
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
                My Listings
              </h1>
              <p className="text-xs sm:text-sm text-neutral-500">
                Manage, update, and upload photos for your parking spaces.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('add')}
              className="px-4 py-2.5 rounded-xl bg-black text-white hover:bg-neutral-800 font-semibold text-xs sm:text-sm flex items-center gap-2 transition self-start sm:self-auto shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Space</span>
            </button>
          </div>

          {listings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-neutral-200 p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-neutral-100 flex items-center justify-center mx-auto text-neutral-400">
                <Layers className="w-6 h-6 stroke-[1.5]" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-neutral-900">No listings created yet</h3>
                <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                  Start monetizing your unused driveway, garage, or commercial space by creating your first listing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('add')}
                className="px-4 py-2 rounded-xl bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition"
              >
                List Your Space
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {listings.map((l) => {
                const coverPhoto = getListingCoverPhoto(l, null);
                const isSelected = l._id === selectedListingId;

                return (
                  <div
                    key={l._id}
                    className={`bg-white rounded-2xl border transition-all overflow-hidden ${
                      isSelected
                        ? 'border-neutral-900 shadow-card ring-1 ring-neutral-900'
                        : 'border-neutral-200 shadow-subtle hover:border-neutral-400 hover:shadow-card'
                    }`}
                  >
                    <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                      {/* Left: Cropped Image + Listing Hierarchy */}
                      <div className="flex flex-col sm:flex-row sm:items-center gap-5 min-w-0 flex-1">
                        <div className="relative w-full sm:w-44 h-40 sm:h-28 rounded-xl bg-neutral-100 overflow-hidden shrink-0 border border-neutral-200/80">
                          {coverPhoto ? (
                            <img
                              src={coverPhoto}
                              alt={l.title}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-neutral-400 gap-1">
                              <Car className="w-6 h-6 stroke-[1.5]" />
                              <span className="font-mono text-[10px]">No Photo</span>
                            </div>
                          )}
                          <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-xs text-white font-mono text-[10px] tabular-nums">
                            {l.photos?.length || 0} photo{(l.photos?.length || 0) === 1 ? '' : 's'}
                          </span>
                        </div>

                        <div className="space-y-2 min-w-0 flex-1">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <h3 className="font-display font-bold text-base sm:text-lg text-neutral-900 tracking-tight truncate">
                              {formatDisplayTitle(l.title)}
                            </h3>
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-semibold tracking-wide border ${
                                l.status === 'APPROVED'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : l.status === 'PENDING_REVIEW'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : l.status === 'REJECTED' || l.status === 'SUSPENDED'
                                  ? 'bg-red-50 text-red-700 border-red-200'
                                  : 'bg-neutral-100 text-neutral-700 border-neutral-200'
                              }`}
                            >
                              {l.status}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500">
                            <span className="inline-flex items-center gap-1 truncate max-w-full">
                              <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                              <span className="truncate">{l.address}, {l.city}</span>
                            </span>
                            <span className="text-neutral-300 hidden sm:inline">•</span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Car className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                              <span>
                                <strong className="text-neutral-800">{l.availableSpots ?? l.totalSpots}</strong>/{l.totalSpots} spots available
                              </span>
                            </span>
                          </div>

                          {l.parkingType && (
                            <div className="flex items-center gap-2 pt-0.5">
                              <span className="px-2 py-0.5 rounded-md bg-neutral-100 border border-neutral-200/70 font-mono text-[10px] text-neutral-600 uppercase">
                                {l.parkingType.replace(/_/g, ' ')}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right: Pricing & Consistent Action Group */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between lg:justify-end gap-4 border-t lg:border-t-0 pt-4 lg:pt-0 border-neutral-100 shrink-0">
                        <div className="text-left sm:text-right tabular-nums">
                          <div className="font-display text-xl font-bold text-neutral-900 tracking-tight">
                            {formatINR(l.hourlyRate)}
                            <span className="text-xs font-normal text-neutral-500">/hr</span>
                          </div>
                          <span className="text-[11px] text-neutral-400 block">
                            Daily: {l.dailyRate ? formatINR(l.dailyRate) : 'N/A'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedListingId(l._id);
                              setPricingSuggestion(null);
                            }}
                            className={`px-3.5 py-2 rounded-full text-xs font-semibold transition ${
                              isSelected
                                ? 'bg-neutral-900 text-white'
                                : 'border border-neutral-200 bg-white text-neutral-800 hover:border-black hover:bg-neutral-50'
                            }`}
                          >
                            {isSelected ? 'Managing Photos' : 'Manage Photos'}
                          </button>

                          {l.status === 'DRAFT' && (
                            <button
                              type="button"
                              onClick={() => handleSubmitListingForReview(l._id)}
                              className="px-3.5 py-2 rounded-[10px] bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors"
                            >
                              Submit for Review
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleGetPriceSuggestion(l._id)}
                            className="p-2 rounded-full border border-neutral-200 text-neutral-700 hover:text-black hover:border-black hover:bg-neutral-50 transition"
                            title="AI Pricing Advisor"
                          >
                            <Sparkles className="w-4 h-4" />
                          </button>

                          {(l.status === 'DRAFT' || l.status === 'REJECTED') && (
                            <button
                              type="button"
                              onClick={() => handleDeleteListing(l._id)}
                              className="p-2 rounded-full border border-transparent text-red-500 hover:bg-red-50 hover:border-red-200 transition"
                              title="Delete Listing"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Expandable Photo Manager when selected */}
                    {isSelected && (
                      <div className="p-5 bg-neutral-50 border-t border-neutral-200 space-y-4">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider">
                            Listing Photos & Cover Image ({l.photos?.length || 0})
                          </h4>
                          <span className="text-[11px] text-neutral-400">
                            Max 5MB each • JPEG, PNG, WebP
                          </span>
                        </div>

                        {/* Photos Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                          {l.photos?.map((photo) => {
                            const photoUrl = resolvePhotoUrl(photo);
                            return (
                              <div
                                key={photo._id}
                                className="relative group rounded-xl overflow-hidden aspect-video bg-neutral-200 border border-neutral-300"
                              >
                                <img
                                  src={photoUrl}
                                  alt="Listing"
                                  className="w-full h-full object-cover"
                                  onError={(e) => handleImageError(e)}
                                />
                                {photo.isPrimary && (
                                  <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-black/80 text-white text-[9px] font-bold">
                                    Cover
                                  </span>
                                )}
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1.5 transition">
                                  {!photo.isPrimary && (
                                    <button
                                      type="button"
                                      onClick={() => handleSetPrimaryPhoto(photo._id)}
                                      className="p-1 rounded-md bg-white text-black text-[10px] font-bold hover:bg-neutral-100"
                                      title="Make Primary Cover"
                                    >
                                      Primary
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleDeletePhoto(photo._id)}
                                    className="p-1 rounded-md bg-red-600 text-white hover:bg-red-700"
                                    title="Delete Photo"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}

                          {/* Upload Box */}
                          <label className="border-2 border-dashed border-neutral-300 rounded-xl flex flex-col items-center justify-center aspect-video p-2 cursor-pointer hover:border-black transition text-center">
                            <Upload className="w-4 h-4 text-neutral-400 mb-1" />
                            <span className="text-[10px] font-bold text-neutral-700">Add Photos</span>
                            <input
                              type="file"
                              multiple
                              accept="image/jpeg,image/png,image/webp"
                              onChange={handlePhotoFileChange}
                              className="hidden"
                            />
                          </label>
                        </div>

                        {photoFiles.length > 0 && (
                          <div className="flex items-center justify-between pt-2">
                            <span className="text-xs text-neutral-600 font-medium">
                              {photoFiles.length} file(s) selected
                            </span>
                            <button
                              type="button"
                              disabled={photoLoading}
                              onClick={handleUploadPhotos}
                              className="px-4 py-1.5 rounded-xl bg-black text-white text-xs font-semibold hover:bg-neutral-800 disabled:opacity-50 transition"
                            >
                              {photoLoading ? 'Uploading...' : 'Save Photos'}
                            </button>
                          </div>
                        )}

                        {/* AI Price Suggestion for Selected Listing */}
                        {pricingSuggestion && (
                          <div className="mt-4 p-4 rounded-xl bg-white border border-neutral-200 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-neutral-900 flex items-center gap-1.5">
                                <Sparkles className="w-4 h-4 text-amber-500" />
                                Gemini AI Recommended Pricing
                              </span>
                              <button
                                type="button"
                                onClick={() => setPricingSuggestion(null)}
                                className="text-neutral-400 hover:text-black"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                            <div className="flex items-baseline gap-4">
                              <div>
                                <span className="text-[10px] text-neutral-400 block">Suggested Hourly</span>
                                <span className="text-lg font-black text-neutral-900">
                                  ₹{pricingSuggestion.suggestedHourlyRate}/hr
                                </span>
                              </div>
                              {pricingSuggestion.suggestedDailyRate && (
                                <div>
                                  <span className="text-[10px] text-neutral-400 block">Suggested Daily</span>
                                  <span className="text-lg font-black text-neutral-900">
                                    ₹{pricingSuggestion.suggestedDailyRate}/day
                                  </span>
                                </div>
                              )}
                            </div>
                            <p className="text-[11px] text-neutral-500 italic">
                              "{pricingSuggestion.reasoning}"
                            </p>
                            <div className="pt-2">
                              <button
                                type="button"
                                disabled={pricingLoading}
                                onClick={() => handleApplySuggestedPrices(l._id)}
                                className="px-3.5 py-1.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 disabled:opacity-50 transition"
                              >
                                {pricingLoading ? 'Applying...' : 'Apply Recommended Rates'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 4: OWNER BOOKINGS (Sheet 18 & Benchmark Style)
      ========================================================================= */}
      {activeTab === 'bookings' && (
        <div className="space-y-6">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              — BOOKINGS
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
              Bookings
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500">
              View booking requests and manage reservations across all your parking spaces.
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: 'ALL', label: `All (${incomingBookings.length})` },
              { id: 'UPCOMING', label: `Upcoming (${upcomingBookings.length})` },
              { id: 'COMPLETED', label: `Completed (${completedBookings.length})` },
              { id: 'CANCELLED', label: `Cancelled (${cancelledBookings.length})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setBookingFilter(f.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                  bookingFilter === f.id
                    ? 'bg-black text-white shadow-sm'
                    : 'bg-white text-neutral-600 border border-neutral-200 hover:bg-neutral-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredBookings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-neutral-200 p-12 text-center space-y-3">
              <Calendar className="w-8 h-8 text-neutral-300 mx-auto" />
              <h3 className="text-sm font-bold text-neutral-900">No bookings match this filter</h3>
              <p className="text-xs text-neutral-500">Check another category or refresh.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredBookings.map((b) => (
                <div
                  key={b._id}
                  className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4 hover:border-neutral-300 transition"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-neutral-900">
                          {b.listing?.title || 'Parking Space'}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            b.status === 'CONFIRMED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : b.status === 'COMPLETED'
                              ? 'bg-neutral-100 text-neutral-700 border-neutral-200'
                              : b.status === 'CANCELLED' || b.status === 'REJECTED'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {b.status}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        Driver: <strong className="text-neutral-800">{b.finder?.name || 'Driver'}</strong> ({b.finder?.email})
                      </p>
                    </div>

                    <div className="text-right tabular-nums">
                      <div className="text-lg font-black text-neutral-900">{formatINR(b.totalPrice ?? b.totalAmount)}</div>
                      <span className="text-[10px] text-neutral-400 block">{b.spotsRequested} spot(s)</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-xl bg-neutral-50 border border-neutral-100 text-xs tabular-nums">
                    <div>
                      <span className="text-[10px] text-neutral-400 block">Date</span>
                      <span className="font-semibold text-neutral-900">
                        {new Date(b.startTime).toLocaleDateString([], {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-neutral-400 block">Time Slot</span>
                      <span className="font-semibold text-neutral-900">
                        {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                        {new Date(b.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-neutral-400 block">Rate</span>
                      <span className="font-semibold text-neutral-900">
                        {formatINR(b.hourlyRateAtBooking ?? b.listing?.hourlyRate ?? 0)}/hr
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-neutral-400 block">Booking ID</span>
                      <span className="font-mono text-[11px] text-neutral-600 truncate block">
                        {b._id.slice(-8).toUpperCase()}
                      </span>
                    </div>
                  </div>

                  {b.status === 'REQUESTED' && (
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
                      <button
                        type="button"
                        onClick={() => handleAcceptBooking(b._id)}
                        className="px-4 py-1.5 rounded-xl bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition"
                      >
                        Accept Reservation
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectBookingModalId(b._id)}
                        className="px-4 py-1.5 rounded-xl border border-neutral-200 text-neutral-700 text-xs font-semibold hover:bg-neutral-50 transition"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 5: EARNINGS (Sheet 19)
      ========================================================================= */}
      {activeTab === 'earnings' && (
        <div className="space-y-6">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              — EARNINGS
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
              Earnings
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500">
              Track your revenue, completed trips, and payout settlements.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-2 hover:border-neutral-300 hover:shadow-card transition-all">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Lifetime Revenue
              </span>
              <div className="text-3xl font-black text-neutral-900 tabular-nums">{formatINR(totalEarnings)}</div>
              <p className="text-[11px] text-neutral-500">Gross earnings to date</p>
            </div>

            <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-2 hover:border-neutral-300 hover:shadow-card transition-all">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                This Month
              </span>
              <div className="text-3xl font-black text-neutral-900 tabular-nums">{formatINR(monthlyEarnings)}</div>
              <p className="text-[11px] text-neutral-500">Current calendar month</p>
            </div>

            <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-2 hover:border-neutral-300 hover:shadow-card transition-all">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Completed Trips
              </span>
              <div className="text-3xl font-black text-neutral-900 tabular-nums">{completedBookings.length}</div>
              <p className="text-[11px] text-neutral-500">Successfully served drivers</p>
            </div>

            <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-2 hover:border-neutral-300 hover:shadow-card transition-all">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Platform Commission
              </span>
              <div className="text-3xl font-black text-neutral-900 tabular-nums">0%</div>
              <p className="text-[11px] text-emerald-600 font-semibold">100% host earnings pass-through</p>
            </div>
          </div>

          {/* Transactions / Settlements Table */}
          <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden shadow-subtle">
            <div className="p-5 border-b border-neutral-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-neutral-900">Recent Completed Payouts</h3>
              <span className="text-xs text-neutral-400 tabular-nums">{completedBookings.length} completed transactions</span>
            </div>

            {completedBookings.length === 0 ? (
              <div className="p-12 text-center text-xs text-neutral-500">
                No completed trip payouts recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-400 font-bold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Space</th>
                      <th className="px-5 py-3">Driver</th>
                      <th className="px-5 py-3">Gross</th>
                      <th className="px-5 py-3">Net Payout</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {completedBookings.map((b) => (
                      <tr key={b._id} className="hover:bg-neutral-50/70 transition-colors">
                        <td className="px-5 py-3 text-neutral-600">
                          {new Date(b.endTime).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-3 font-semibold text-neutral-900">
                          {b.listing?.title || 'Parking Space'}
                        </td>
                        <td className="px-5 py-3 text-neutral-600">{b.finder?.name || 'Driver'}</td>
                        <td className="px-5 py-3 font-bold text-neutral-900">{formatINR(b.totalPrice ?? b.totalAmount)}</td>
                        <td className="px-5 py-3 font-black text-emerald-600">{formatINR(b.totalPrice ?? b.totalAmount)}</td>
                        <td className="px-5 py-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Processed
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 6: VERIFICATION & COMPLIANCE
      ========================================================================= */}
      {activeTab === 'verification' && (() => {
        const approvedTypes = new Set(
          documents.filter((d) => d.verificationStatus === 'APPROVED').map((d) => d.documentType)
        );
        const pendingTypes = new Set(
          documents.filter((d) => d.verificationStatus === 'PENDING').map((d) => d.documentType)
        );
        const replacingDoc = replaceDocId ? documents.find((d) => d._id === replaceDocId) : null;

        return (
          <div className="space-y-6">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                — VERIFICATION & COMPLIANCE
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
                Host Verification & Documents
              </h1>
              <p className="text-xs sm:text-sm text-neutral-500">
                Submit identity and property ownership documents for admin review.
              </p>
            </div>

            {/* Verification Checklist */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Verification Requirements
                </h2>
                <p className="text-xs text-neutral-600">
                  Complete both required checks to unlock Verified Host status.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {[
                  { key: 'GOVERNMENT_ID', label: 'Government-Issued ID' },
                  { key: 'ADDRESS_PROOF', label: 'Address Documentation' },
                ].map((req) => {
                  const isApproved = approvedTypes.has(req.key);
                  const isPending = pendingTypes.has(req.key);
                  return (
                    <div
                      key={req.key}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold ${
                        isApproved
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : isPending
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-neutral-50 text-neutral-600 border-neutral-200'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{req.label}</span>
                      <span className="text-[10px] opacity-80">
                        ({isApproved ? 'Verified' : isPending ? 'Under Review' : 'Required'})
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Upload Box */}
              <div className="lg:col-span-5 bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
                <h3 className="text-sm font-bold text-neutral-900 border-b border-neutral-100 pb-2">
                  {replacingDoc ? 'Replace Rejected Document' : 'Upload Compliance Document'}
                </h3>
                <p className="text-xs text-neutral-500 leading-relaxed">
                  Verification documents are securely uploaded to private cloud storage and accessed strictly by verified platform administrators.
                </p>

                {replacingDoc && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1.5">
                    <p className="font-bold text-amber-900">
                      Replacing Rejected Document: {replacingDoc.documentType}
                    </p>
                    {replacingDoc.rejectionReason && (
                      <p className="text-[11px] text-amber-800">
                        <strong>Reason:</strong> {replacingDoc.rejectionReason}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setReplaceDocId(null);
                        setDocFile(null);
                      }}
                      className="text-[11px] font-bold text-neutral-800 underline hover:text-black"
                    >
                      Cancel Replacement
                    </button>
                  </div>
                )}

                {!providerProfile ? (
                  <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2">
                    <span className="text-xs font-bold text-neutral-900 block">Profile Required</span>
                    <p className="text-xs text-neutral-500">
                      Complete your host profile before submitting verification documents.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowProfileModal(true)}
                      className="px-3 py-1.5 rounded-xl bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition"
                    >
                      Setup Profile
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleUploadOrReplaceDocument} className="space-y-4 text-xs">
                    <div>
                      <label className="block font-bold text-neutral-700 mb-1">Document Type *</label>
                      <select
                        value={replacingDoc ? replacingDoc.documentType : docType}
                        onChange={(e) => setDocType(e.target.value)}
                        disabled={Boolean(replacingDoc)}
                        className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-neutral-900 focus:outline-none focus:border-black disabled:bg-neutral-100 disabled:text-neutral-500"
                      >
                        {DOCUMENT_TYPES.map((t) => {
                          const isApproved = approvedTypes.has(t.value);
                          const isPending = pendingTypes.has(t.value);
                          let statusNote = '';
                          if (isApproved) statusNote = ' (Verified)';
                          else if (isPending) statusNote = ' (Under Review)';

                          return (
                            <option
                              key={t.value}
                              value={t.value}
                              disabled={!replacingDoc && (isApproved || isPending)}
                            >
                              {t.label}{statusNote}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-neutral-700 mb-1">
                        File (PDF, JPEG, PNG • Max 10MB) *
                      </label>
                      <input
                        type="file"
                        required
                        accept="application/pdf,image/jpeg,image/png,image/webp"
                        onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                        className="block w-full text-xs text-neutral-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-neutral-100 file:text-neutral-800 hover:file:bg-neutral-200"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={docLoading || !docFile}
                      className="w-full py-2.5 rounded-xl bg-black text-white font-semibold text-xs hover:bg-neutral-800 disabled:opacity-50 transition shadow-sm"
                    >
                      {docLoading
                        ? 'Uploading...'
                        : replacingDoc
                        ? 'Submit Replacement Document'
                        : 'Upload Document'}
                    </button>
                  </form>
                )}
              </div>

              {/* Submitted Docs */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
                <h3 className="text-sm font-bold text-neutral-900 border-b border-neutral-100 pb-2">
                  Submitted Documents ({documents.length})
                </h3>

                {documents.length === 0 ? (
                  <div className="p-8 text-center text-xs text-neutral-400">
                    No documents submitted yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {documents.map((doc) => (
                      <div
                        key={doc._id}
                        className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 text-xs space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-neutral-900">{doc.documentType}</span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              doc.verificationStatus === 'APPROVED'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : doc.verificationStatus === 'REJECTED'
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {doc.verificationStatus === 'APPROVED'
                              ? 'Verified'
                              : doc.verificationStatus === 'REJECTED'
                              ? 'Rejected'
                              : 'Under Review'}
                          </span>
                        </div>

                        <p className="text-[11px] text-neutral-500">
                          {doc.originalFilename} • {Math.round((doc.fileSize || 0) / 1024)} KB
                        </p>

                        {doc.rejectionReason && (
                          <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[11px]">
                            <strong>Admin Rejection Reason:</strong> {doc.rejectionReason}
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-2 border-t border-neutral-200">
                          <button
                            type="button"
                            onClick={() => handleViewOwnDocument(doc._id)}
                            className="text-xs font-bold text-neutral-900 hover:underline"
                          >
                            View Signed Document →
                          </button>

                          {doc.verificationStatus === 'REJECTED' && (
                            <button
                              type="button"
                              onClick={() => {
                                setReplaceDocId(doc._id);
                                setDocType(doc.documentType);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="text-xs font-bold text-red-700 hover:underline flex items-center gap-1"
                            >
                              <span>Replace Document ↺</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* =========================================================================
          TAB 7: PRICE NEGOTIATIONS
      ========================================================================= */}
      {activeTab === 'negotiations' && (
        <div className="space-y-6">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              — PRICE OFFERS
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
              Incoming Price Offers
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500">
              Review driver offers and submit counter-proposals in real-time.
            </p>
          </div>

          {negotiations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-neutral-200 p-12 text-center text-xs text-neutral-400">
              No price offers from drivers at this time.
            </div>
          ) : (
            <div className="space-y-3">
              {negotiations.map((neg) => (
                <div
                  key={neg._id}
                  className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-neutral-900">
                        {neg.listing?.title || 'Parking Space'}
                      </h4>
                      <p className="text-xs text-neutral-500">
                        From: <strong className="text-neutral-800">{neg.finder?.name || 'Driver'}</strong>
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        neg.status === 'ACCEPTED'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : neg.status === 'COUNTERED'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : neg.status === 'REJECTED'
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : 'bg-neutral-100 text-neutral-700 border-neutral-200'
                      }`}
                    >
                      {neg.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-neutral-50 border border-neutral-100 text-xs">
                    <div>
                      <span className="text-[10px] text-neutral-400 block">Original Rate</span>
                      <span className="font-semibold text-neutral-400 line-through">
                        ₹{neg.originalHourlyRate}/hr
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-neutral-400 block">Driver's Offer</span>
                      <span className="font-bold text-neutral-900">₹{neg.proposedHourlyRate}/hr</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-neutral-400 block">Agreed Rate</span>
                      <span className="font-black text-emerald-600">
                        {neg.agreedHourlyRate ? `₹${neg.agreedHourlyRate}/hr` : '—'}
                      </span>
                    </div>
                  </div>

                  {neg.status === 'PENDING' && (
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
                      <button
                        type="button"
                        onClick={() => handleAcceptOffer(neg._id)}
                        className="px-3.5 py-1.5 rounded-xl bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition"
                      >
                        Accept (₹{neg.proposedHourlyRate}/hr)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCounterModalNeg(neg);
                          setCounterPrice(String(neg.proposedHourlyRate));
                        }}
                        className="px-3.5 py-1.5 rounded-xl border border-neutral-200 text-neutral-700 text-xs font-semibold hover:bg-neutral-50 transition"
                      >
                        Counteroffer
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRejectModalNeg(neg);
                          setRejectReason('');
                        }}
                        className="px-3.5 py-1.5 rounded-xl border border-neutral-200 text-red-600 text-xs font-semibold hover:bg-red-50 transition"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          MODALS
      ========================================================================= */}
      {/* Profile Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <h3 className="font-bold text-base text-neutral-900">Host Profile Settings</h3>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="text-neutral-400 hover:text-black"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Business Name (Optional)</label>
                <input
                  type="text"
                  value={profileForm.businessName}
                  onChange={(e) => setProfileForm({ ...profileForm, businessName: e.target.value })}
                  placeholder="e.g. Metro Parkings Ltd."
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-neutral-900 focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={profileForm.phoneNumber}
                  onChange={(e) => setProfileForm({ ...profileForm, phoneNumber: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-neutral-900 focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">Physical Address *</label>
                <textarea
                  required
                  rows={3}
                  value={profileForm.address}
                  onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                  placeholder="Registered host billing address..."
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-neutral-900 focus:outline-none focus:border-black"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="px-4 py-2 rounded-xl border border-neutral-200 text-neutral-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={profileLoading}
                  className="px-4 py-2 rounded-xl bg-black text-white font-semibold hover:bg-neutral-800 disabled:opacity-50"
                >
                  {profileLoading ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Booking Modal */}
      {rejectBookingModalId && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <h3 className="font-bold text-sm text-neutral-900">Decline Reservation Request</h3>
            <p className="text-xs text-neutral-500">
              Provide a reason for declining this driver reservation:
            </p>
            <textarea
              rows={3}
              required
              value={rejectBookingReason}
              onChange={(e) => setRejectBookingReason(e.target.value)}
              placeholder="e.g. Maintenance scheduled, spot unavailable during requested hours..."
              className="w-full p-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
            />
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRejectBookingModalId(null)}
                className="px-3.5 py-1.5 rounded-xl border border-neutral-200 text-neutral-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRejectBooking}
                disabled={!rejectBookingReason.trim()}
                className="px-3.5 py-1.5 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50"
              >
                Confirm Decline
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Counter Offer Modal */}
      {counterModalNeg && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <h3 className="font-bold text-sm text-neutral-900">Submit Counteroffer</h3>
            <form onSubmit={handleSubmitCounter} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Proposed Hourly Rate (₹) *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={counterPrice}
                  onChange={(e) => setCounterPrice(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Note to Driver (Optional)
                </label>
                <input
                  type="text"
                  value={counterMessage}
                  onChange={(e) => setCounterMessage(e.target.value)}
                  placeholder="e.g. Lowest rate I can offer for weekend slot"
                  className="w-full p-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCounterModalNeg(null)}
                  className="px-3.5 py-1.5 rounded-xl border border-neutral-200 text-neutral-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-xl bg-black text-white text-xs font-semibold hover:bg-neutral-800"
                >
                  Send Counteroffer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProviderDashboardPage;
