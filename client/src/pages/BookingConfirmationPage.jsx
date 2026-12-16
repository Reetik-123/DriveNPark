import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import api from '../services/api';
import { getListingCoverPhoto, handleImageError } from '../utils/imageHelper';
import { formatListingLocation } from '../utils/textHelper';
import {
  ArrowLeft,
  Check,
  Calendar,
  Clock,
  Hourglass,
  CreditCard,
  MapPin,
  Car,
  Search,
} from 'lucide-react';

export const BookingConfirmationPage = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [booking, setBooking] = useState(location.state?.booking || null);
  const [listing, setListing] = useState(location.state?.listing || null);
  const [payment, setPayment] = useState(location.state?.payment || null);
  const [loading, setLoading] = useState(!booking);

  useEffect(() => {
    if (!booking && bookingId) {
      setLoading(true);
      api.get(`/bookings/${bookingId}`)
        .then((res) => {
          const b = res.data.booking;
          setBooking(b);
          if (b?.listing) {
            setListing(typeof b.listing === 'object' ? b.listing : null);
          }
        })
        .catch((err) => console.warn('Could not fetch confirmation booking:', err))
        .finally(() => setLoading(false));
    }
  }, [bookingId]);

  const bookingCode = booking?._id
    ? `PMT${booking._id.slice(-6).toUpperCase()}`
    : 'PMT126348';

  const dateFormatted = booking?.startTime
    ? new Date(booking.startTime).toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Tue, 24 Nov 2026';

  const timeFormatted = booking?.startTime && booking?.endTime
    ? `${new Date(booking.startTime).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })} - ${new Date(booking.endTime).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })}`
    : '10:00 AM - 12:00 PM';

  const durationHours = booking?.startTime && booking?.endTime
    ? Math.max(1, Math.ceil((new Date(booking.endTime) - new Date(booking.startTime)) / (1000 * 60 * 60)))
    : 2;

  const paymentMethodLabel = location.state?.paymentMethod === 'UPI'
    ? 'Paid (UPI)'
    : location.state?.paymentMethod === 'NETBANKING'
    ? 'Paid (Net Banking)'
    : 'Paid (Card)';

  const totalAmount = booking?.totalPrice || payment?.amount || 120;

  const photoUrl = getListingCoverPhoto(listing);

  return (
    <div className="py-6 sm:py-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Back Button */}
      <button
        onClick={() => navigate('/listings')}
        className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-neutral-600 hover:text-black transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Find Parking</span>
      </button>

      {/* Center Success Hero */}
      <div className="text-center space-y-3 pt-2">
        {/* Animated Black Checkmark Icon */}
        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-black text-white flex items-center justify-center mx-auto shadow-md ring-8 ring-neutral-100">
          <Check className="w-7 h-7 stroke-[3]" />
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-neutral-900 pt-2">
          Booking Confirmed!
        </h1>
        <p className="text-xs sm:text-sm text-neutral-500 max-w-md mx-auto leading-relaxed">
          Your parking space has been successfully booked. A confirmation has been sent to your email.
        </p>
      </div>

      {/* Top Details Card with ID & Status */}
      <div className="bg-white rounded-2xl border border-neutral-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex items-center justify-between">
        <div>
          <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
            Booking ID
          </span>
          <div className="text-base sm:text-lg font-extrabold text-neutral-900 tracking-tight mt-0.5">
            {bookingCode}
          </div>
        </div>

        <div className="text-right">
          <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider block">
            Booking Status
          </span>
          <div className="mt-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Check className="w-3 h-3 stroke-[2.5]" />
              <span>Confirmed</span>
            </span>
          </div>
        </div>
      </div>

      {/* Two-Column Grid: Details Left, Space Right */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {/* Left: Booking Details */}
        <div className="bg-white rounded-2xl border border-neutral-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.02)] space-y-4">
          <h3 className="text-sm font-bold text-neutral-900 uppercase tracking-tight">
            Booking Details
          </h3>

          <div className="divide-y divide-neutral-100 text-xs sm:text-sm space-y-3">
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-3 text-neutral-500">
                <Calendar className="w-4 h-4 text-neutral-400" />
                <span>Date</span>
              </div>
              <span className="font-semibold text-neutral-900">{dateFormatted}</span>
            </div>

            <div className="flex items-center justify-between pt-3">
              <div className="flex items-center gap-3 text-neutral-500">
                <Clock className="w-4 h-4 text-neutral-400" />
                <span>Time</span>
              </div>
              <span className="font-semibold text-neutral-900">{timeFormatted}</span>
            </div>

            <div className="flex items-center justify-between pt-3">
              <div className="flex items-center gap-3 text-neutral-500">
                <Hourglass className="w-4 h-4 text-neutral-400" />
                <span>Duration</span>
              </div>
              <span className="font-semibold text-neutral-900">{durationHours} hours</span>
            </div>

            <div className="flex items-center justify-between pt-3">
              <div className="flex items-center gap-3 text-neutral-500">
                <CreditCard className="w-4 h-4 text-neutral-400" />
                <span>Payment</span>
              </div>
              <span className="font-semibold text-neutral-900">{paymentMethodLabel}</span>
            </div>
          </div>
        </div>

        {/* Right: Parking Space Mini Card */}
        <div className="bg-white rounded-2xl border border-neutral-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.02)] space-y-4">
          <div className="h-32 rounded-xl overflow-hidden bg-neutral-100 border border-neutral-200/60">
            <img
              src={photoUrl}
              alt={listing?.title || 'Parking Space'}
              className="w-full h-full object-cover"
              onError={(e) => handleImageError(e)}
            />
          </div>

          <div>
            <h4 className="text-base font-bold text-neutral-900">
              {listing?.title || 'Indiranagar Parking'}
            </h4>
            <p className="text-xs text-neutral-500 mt-0.5 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
              <span>
                {formatListingLocation(listing)}
              </span>
            </p>
            <div className="mt-2">
              <span className="px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-700 text-[10px] font-semibold capitalize">
                {listing?.parkingType ? listing.parkingType.toLowerCase() : 'Covered'}
              </span>
            </div>
          </div>

          <div className="border-t border-neutral-100 pt-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500">Total Amount</span>
            <span className="text-xl font-black text-neutral-900">₹{totalAmount}</span>
          </div>
        </div>
      </div>

      {/* Bottom Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
        <button
          onClick={() => navigate('/finder/bookings')}
          className="w-full sm:w-auto px-6 py-3 rounded-full bg-black text-white hover:bg-neutral-800 font-semibold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 group shadow-sm"
        >
          <span>View My Bookings</span>
          <span className="transition-transform group-hover:translate-x-0.5">→</span>
        </button>

        <button
          onClick={() => navigate('/listings')}
          className="w-full sm:w-auto px-6 py-3 rounded-full bg-white text-neutral-800 border border-neutral-300 hover:border-black font-semibold text-xs sm:text-sm transition-all flex items-center justify-center gap-2"
        >
          <Search className="w-4 h-4" />
          <span>Find Another Space</span>
        </button>
      </div>
    </div>
  );
};

export default BookingConfirmationPage;

