import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatisticsCard from '../../components/renter/StatisticsCard';
import BookingStatusBadge from '../../components/renter/BookingStatusBadge';
import EmptyState from '../../components/renter/EmptyState';
import ReviewModal from '../../components/ReviewModal';
import ReportIncidentModal from '../../components/ReportIncidentModal';
import { getListingCoverPhoto, handleImageError } from '../../utils/imageHelper';
import { formatListingLocation } from '../../utils/textHelper';
import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  Car,
  MapPin,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Star,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';

export const FinderBookingsPage = () => {
  const navigate = useNavigate();
  const { success: toastSuccess, error: toastError } = useToast();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL'); // 'ALL' | 'UPCOMING' | 'COMPLETED' | 'CANCELLED'
  const [expandedId, setExpandedId] = useState(null);

  // Modals state
  const [reviewBooking, setReviewBooking] = useState(null);
  const [incidentBooking, setIncidentBooking] = useState(null);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/bookings/my');
      setBookings(res.data.bookings || []);
    } catch (err) {
      toastError(err.customMessage || 'Failed to load reservations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      await api.patch(`/bookings/${bookingId}/cancel`, {
        reason: 'Cancelled by driver from bookings page',
      });
      toastSuccess('Reservation cancelled successfully.');
      loadBookings();
    } catch (err) {
      toastError(err.response?.data?.message || err.customMessage || 'Failed to cancel reservation.');
    }
  };

  const handleCompleteBooking = async (bookingId) => {
    try {
      await api.patch(`/bookings/${bookingId}/complete`);
      toastSuccess('Booking marked as completed! You can now write a review.');
      loadBookings();
    } catch (err) {
      toastError(err.response?.data?.message || err.customMessage || 'Failed to complete booking.');
    }
  };

  // Metrics
  const totalBookings = bookings.length;
  const activeUpcoming = bookings.filter((b) =>
    ['CONFIRMED', 'REQUESTED'].includes(b.status)
  ).length;
  const completedCount = bookings.filter((b) => b.status === 'COMPLETED').length;
  const cancelledCount = bookings.filter((b) =>
    ['CANCELLED', 'REJECTED'].includes(b.status)
  ).length;

  // Filter tabs
  const filteredBookings = bookings.filter((b) => {
    if (activeTab === 'ALL') return true;
    if (activeTab === 'UPCOMING') return ['CONFIRMED', 'REQUESTED'].includes(b.status);
    if (activeTab === 'COMPLETED') return b.status === 'COMPLETED';
    if (activeTab === 'CANCELLED') return ['CANCELLED', 'REJECTED'].includes(b.status);
    return true;
  });

  return (
    <div className="py-6 sm:py-8 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Header Card */}
      <div className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-subtle p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="eyebrow text-[#2563EB] font-semibold block">
            FINDER // RESERVATIONS
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.02em] text-[#0F172A]">
            My Parking Bookings
          </h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            View booking status, directions, payments, and leave verified reviews.
          </p>
        </div>

        <button
          onClick={() => navigate('/listings')}
          className="self-start sm:self-auto px-4 py-2.5 rounded-[10px] bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-xs sm:text-[13px] transition-colors flex items-center gap-2 shadow-xs"
        >
          <Car className="w-4 h-4 stroke-[2]" />
          <span>Find New Spot</span>
        </button>
      </div>

      {/* 4-Column Metric Bar */}
      <div className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-subtle grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0] overflow-hidden">
        {[
          { label: '01 // TOTAL BOOKINGS', value: totalBookings, sub: 'Lifetime reservations' },
          { label: '02 // ACTIVE / UPCOMING', value: activeUpcoming, sub: 'Confirmed or requested' },
          { label: '03 // COMPLETED', value: completedCount, sub: 'Past verified visits' },
          { label: '04 // CANCELLED', value: cancelledCount, sub: 'Cancelled or declined' },
        ].map((item) => (
          <div key={item.label} className="p-5 sm:p-6">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#94A3B8] block font-semibold">
              {item.label}
            </span>
            <div className="font-mono text-2xl sm:text-3xl font-extrabold text-[#0F172A] tabular-nums mt-2">
              {item.value}
            </div>
            <p className="text-[11px] text-[#475569] mt-1">{item.sub}</p>
          </div>
        ))}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2.5 overflow-x-auto text-xs sm:text-[13px]">
        {[
          { key: 'ALL', label: 'All' },
          { key: 'UPCOMING', label: 'Upcoming' },
          { key: 'COMPLETED', label: 'Completed' },
          { key: 'CANCELLED', label: 'Cancelled' },
        ].map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 rounded-[10px] font-semibold transition-all ${
                isActive
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Bookings List */}
      <div className="space-y-4">
        {loading ? (
          <div className="bg-white rounded-2xl border border-neutral-200 p-12 text-center text-xs text-neutral-400 animate-pulse">
            Loading your bookings...
          </div>
        ) : filteredBookings.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title={activeTab === 'ALL' ? 'No bookings found' : `No ${activeTab.toLowerCase()} bookings`}
            description="You don't have any bookings matching this filter. Search for a spot near your destination."
            actionText="Find a Parking Space"
            onAction={() => navigate('/listings')}
          />
        ) : (
          filteredBookings.map((b) => {
            const isExpanded = expandedId === b._id;
            const title = b.listing?.title || 'Parking Space';
            const locationText = formatListingLocation(b.listing);

            const photoUrl = getListingCoverPhoto(b.listing);

            const dateStr = b.startTime
              ? new Date(b.startTime).toLocaleDateString('en-IN', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : 'Flexible Date';

            const timeStr = b.startTime && b.endTime
              ? `${new Date(b.startTime).toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                })} - ${new Date(b.endTime).toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                })}`
              : '10:00 AM - 12:00 PM';

            const durationHours = b.startTime && b.endTime
              ? Math.max(1, Math.ceil((new Date(b.endTime) - new Date(b.startTime)) / (1000 * 60 * 60)))
              : 2;

            const canCancel = ['REQUESTED', 'CONFIRMED'].includes(b.status);
            const canReview = b.status === 'COMPLETED';
            const canComplete = b.status === 'CONFIRMED';
            const canPay = b.status === 'CONFIRMED';

            return (
              <div
                key={b._id}
                className="bg-white rounded-2xl border border-neutral-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition-all hover:border-neutral-300 space-y-4"
              >
                {/* Main Card Row */}
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  {/* Left: Thumbnail + Title & Details */}
                  <div className="flex items-start gap-4">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-neutral-100 border border-neutral-200/60 shrink-0">
                      <img
                        src={photoUrl}
                        alt={title}
                        className="w-full h-full object-cover"
                        onError={(e) => handleImageError(e)}
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base sm:text-lg font-bold text-neutral-900">
                          {title}
                        </h3>
                        <BookingStatusBadge status={b.status} />
                      </div>

                      <p className="text-xs text-neutral-500 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                        <span>{locationText}</span>
                      </p>

                      <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-neutral-500">
                        <span className="px-2 py-0.5 rounded-md bg-neutral-100 font-semibold text-neutral-700 capitalize">
                          {b.listing?.parkingType ? b.listing.parkingType.toLowerCase() : 'Covered'}
                        </span>
                        <span>•</span>
                        <span>{dateStr}</span>
                        <span>•</span>
                        <span>{timeStr} ({durationHours}h)</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Amount & Actions */}
                  <div className="flex flex-row md:flex-col items-center md:items-end justify-between w-full md:w-auto gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-neutral-100">
                    <div className="text-left md:text-right">
                      <span className="text-[11px] text-neutral-400 block font-medium">
                        Total Amount
                      </span>
                      <span className="text-lg sm:text-xl font-black text-neutral-900">
                        ₹{b.totalPrice || 0}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {canPay && (
                        <button
                          type="button"
                          onClick={() => navigate(`/checkout/${b._id}`)}
                          className="px-3.5 py-1.5 rounded-full bg-black text-white hover:bg-neutral-800 text-xs font-semibold transition-all shadow-sm"
                        >
                          Pay Now
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : b._id)}
                        className="px-3.5 py-1.5 rounded-full border border-neutral-200 text-neutral-800 hover:border-black text-xs font-semibold transition-all flex items-center gap-1"
                      >
                        <span>{isExpanded ? 'Hide Details' : 'View Details'}</span>
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Collapsible Expanded Details */}
                {isExpanded && (
                  <div className="pt-4 border-t border-neutral-100 text-xs text-neutral-600 space-y-4 animate-in fade-in duration-150">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-neutral-50 p-4 rounded-xl">
                      <div>
                        <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wide block">
                          Booking ID
                        </span>
                        <span className="font-bold text-neutral-900 font-mono">
                          #{b._id}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wide block">
                          Hourly Rate
                        </span>
                        <span className="font-bold text-neutral-900">
                          ₹{b.hourlyRateAtBooking || b.listing?.hourlyRate || 60} / hour
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wide block">
                          Host Confirmation
                        </span>
                        <span className="font-bold text-neutral-900">
                          {b.confirmedAt
                            ? `Confirmed on ${new Date(b.confirmedAt).toLocaleDateString()}`
                            : 'Pending host approval'}
                        </span>
                      </div>
                    </div>

                    {/* Action buttons bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <div className="flex items-center gap-2">
                        {canReview && (
                          <button
                            type="button"
                            onClick={() => setReviewBooking(b)}
                            className="px-4 py-2 rounded-xl bg-black text-white hover:bg-neutral-800 text-xs font-semibold flex items-center gap-1.5 transition-all"
                          >
                            <Star className="w-3.5 h-3.5" />
                            <span>Leave Review</span>
                          </button>
                        )}

                        {canComplete && (
                          <button
                            type="button"
                            onClick={() => handleCompleteBooking(b._id)}
                            className="px-4 py-2 rounded-xl border border-neutral-300 text-neutral-800 hover:border-black text-xs font-semibold transition-all"
                          >
                            Mark Completed
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setIncidentBooking(b)}
                          className="px-4 py-2 rounded-xl border border-neutral-200 text-neutral-600 hover:text-black text-xs font-semibold transition-all flex items-center gap-1.5"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Report Issue</span>
                        </button>
                      </div>

                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => handleCancelBooking(b._id)}
                          className="px-4 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold transition-all"
                        >
                          Cancel Booking
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Review Modal */}
      {reviewBooking && (
        <ReviewModal
          isOpen={Boolean(reviewBooking)}
          onClose={() => setReviewBooking(null)}
          bookingId={reviewBooking._id}
          listingId={reviewBooking.listing?._id || reviewBooking.listing}
          onSuccess={() => {
            setReviewBooking(null);
            loadBookings();
          }}
        />
      )}

      {/* Incident Modal */}
      {incidentBooking && (
        <ReportIncidentModal
          isOpen={Boolean(incidentBooking)}
          onClose={() => setIncidentBooking(null)}
          booking={incidentBooking}
          onSuccess={() => {
            setIncidentBooking(null);
            loadBookings();
          }}
        />
      )}
    </div>
  );
};

export default FinderBookingsPage;
