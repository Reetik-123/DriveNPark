import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import BookingProgress from '../components/renter/BookingProgress';
import { getListingCoverPhoto, handleImageError } from '../utils/imageHelper';
import { formatListingLocation } from '../utils/textHelper';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Hourglass,
  CreditCard,
  Building,
  Smartphone,
  ShieldCheck,
  AlertCircle,
  Layers,
  MapPin,
  Check,
} from 'lucide-react';

export const CheckoutPage = () => {
  const { bookingId: paramBookingId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser } = useAuth();
  const { success: toastSuccess, error: toastError } = useToast();

  const [bookingId, setBookingId] = useState(paramBookingId || '');
  const [booking, setBooking] = useState(location.state?.booking || null);
  const [listing, setListing] = useState(location.state?.listing || null);
  const [loading, setLoading] = useState(!booking);
  const [myBookings, setMyBookings] = useState([]);

  // Payment Options
  const [paymentMethod, setPaymentMethod] = useState('CARD'); // 'CARD' | 'UPI' | 'NETBANKING'
  const [simulationOutcome, setSimulationOutcome] = useState('SUCCESS'); // 'SUCCESS' | 'FAIL'
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Fetch user's bookings if bookingId wasn't passed or to allow selector
  useEffect(() => {
    api.get('/bookings/my')
      .then((res) => {
        const list = res.data.bookings || [];
        setMyBookings(list);
        if (!bookingId && list.length > 0) {
          const defaultBooking = list.find((b) => b.status === 'CONFIRMED') || list[0];
          setBookingId(defaultBooking._id);
        }
      })
      .catch((err) => console.warn('Could not load user bookings:', err));
  }, []);

  // Fetch full booking details when bookingId changes
  useEffect(() => {
    if (bookingId) {
      setLoading(true);
      setErrorMessage('');
      api.get(`/bookings/${bookingId}`)
        .then((res) => {
          const b = res.data.booking;
          setBooking(b);
          if (b.listing) {
            setListing(typeof b.listing === 'object' ? b.listing : null);
          }
        })
        .catch((err) => {
          setErrorMessage(err.response?.data?.message || 'Unable to load booking details.');
        })
        .finally(() => setLoading(false));
    }
  }, [bookingId]);

  const handlePayAndConfirm = async () => {
    if (!booking) return;

    setIsProcessing(true);
    setErrorMessage('');

    try {
      // 1. Check if booking is in REQUESTED status
      if (booking.status === 'REQUESTED') {
        // If booking is pending host confirmation, inform user
        setErrorMessage(
          'This booking is currently in REQUESTED status awaiting host confirmation. Once approved by the host, you can complete payment with one click.'
        );
        toastError('Host confirmation pending.');
        setIsProcessing(false);
        return;
      }

      // 2. Initiate Payment Order
      const initRes = await api.post('/payments/initiate', {
        bookingId: booking._id,
        paymentMethod: paymentMethod === 'CARD' ? 'CARD' : paymentMethod === 'UPI' ? 'UPI' : 'NET_BANKING',
      });

      const payment = initRes.data?.payment;
      if (!payment?._id) {
        throw new Error('Payment initiation failed.');
      }

      // 3. Process Payment via mock payment gateway
      const processRes = await api.post('/payments/process', {
        paymentId: payment._id,
        simulationOutcome,
        failureReason: simulationOutcome === 'FAIL' ? 'Insufficient simulated funds' : undefined,
      });

      if (simulationOutcome === 'SUCCESS') {
        toastSuccess('Payment successful! Booking confirmed.');
        navigate(`/booking/confirmation/${booking._id}`, {
          state: {
            booking,
            listing,
            payment: processRes.data?.payment,
            paymentMethod,
          },
        });
      } else {
        const failReason = processRes.data?.payment?.failureReason || 'Payment declined by bank gateway.';
        setErrorMessage(failReason);
        toastError(failReason);
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.customMessage || 'Payment processing failed.';
      setErrorMessage(msg);
      toastError(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const durationHours = booking?.startTime && booking?.endTime
    ? Math.max(1, Math.ceil((new Date(booking.endTime) - new Date(booking.startTime)) / (1000 * 60 * 60)))
    : location.state?.durationHours || 2;

  const hourlyRate = booking?.hourlyRateAtBooking || listing?.hourlyRate || 60;
  const totalAmount = booking?.totalPrice || durationHours * hourlyRate;

  const dateFormatted = booking?.startTime
    ? new Date(booking.startTime).toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : location.state?.dateStr || 'Tue, 24 Nov 2026';

  const timeFormatted = booking?.startTime && booking?.endTime
    ? `${new Date(booking.startTime).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })} - ${new Date(booking.endTime).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })}`
    : `${location.state?.startTimeStr || '10:00 AM'} - ${location.state?.endTimeStr || '12:00 PM'}`;

  const photoUrl = getListingCoverPhoto(listing);

  return (
    <div className="py-6 sm:py-8 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Top Back Navigation */}
      <button
        onClick={() => (listing?._id ? navigate(`/listings/${listing._id}`) : navigate('/listings'))}
        className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-neutral-600 hover:text-black transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Space Details</span>
      </button>

      {/* Heading & Subtitle */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-900">
          Complete Your Booking
        </h1>
        <p className="text-xs sm:text-sm text-neutral-500">
          Review your booking details, choose a payment method and confirm.
        </p>
      </div>

      {/* 3-Step Progress Bar */}
      <BookingProgress currentStep={2} />

      {/* Main Grid: Left Details & Payment, Right Space & Price Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-2">
        {/* Left Column (7 cols): Booking Details & Payment Method */}
        <div className="lg:col-span-7 space-y-6">
          {/* Booking Details Card */}
          <div className="bg-white rounded-2xl border border-neutral-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.02)] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-neutral-900">
                Booking Details
              </h2>
              {myBookings.length > 1 && (
                <select
                  value={bookingId}
                  onChange={(e) => setBookingId(e.target.value)}
                  className="text-xs p-1.5 rounded-lg border border-neutral-200 bg-neutral-50 text-neutral-700"
                >
                  {myBookings.map((b) => (
                    <option key={b._id} value={b._id}>
                      #{b._id.slice(-6)} - {b.listing?.title || 'Space'} ({b.status})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="divide-y divide-neutral-100 text-xs sm:text-sm space-y-3 pt-1">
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
            </div>
          </div>

          {/* Payment Method Card */}
          <div className="bg-white rounded-2xl border border-neutral-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.02)] space-y-4">
            <div>
              <h2 className="text-base font-bold text-neutral-900">Payment Method</h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Choose a secure payment option to confirm your booking.
              </p>
            </div>

            <div className="space-y-2.5">
              {/* Option 1: Credit / Debit Card */}
              <label
                onClick={() => setPaymentMethod('CARD')}
                className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === 'CARD'
                    ? 'border-neutral-900 bg-neutral-50/50 ring-1 ring-neutral-900'
                    : 'border-neutral-200 hover:border-neutral-300'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      paymentMethod === 'CARD' ? 'border-black' : 'border-neutral-300'
                    }`}
                  >
                    {paymentMethod === 'CARD' && (
                      <div className="w-2 h-2 rounded-full bg-black" />
                    )}
                  </div>
                  <CreditCard className="w-5 h-5 text-neutral-800 shrink-0" />
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-neutral-900">
                      Credit / Debit Card
                    </p>
                    <p className="text-[11px] text-neutral-400">
                      Visa, Mastercard, RuPay
                    </p>
                  </div>
                </div>
              </label>

              {/* Option 2: UPI */}
              <label
                onClick={() => setPaymentMethod('UPI')}
                className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === 'UPI'
                    ? 'border-neutral-900 bg-neutral-50/50 ring-1 ring-neutral-900'
                    : 'border-neutral-200 hover:border-neutral-300'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      paymentMethod === 'UPI' ? 'border-black' : 'border-neutral-300'
                    }`}
                  >
                    {paymentMethod === 'UPI' && (
                      <div className="w-2 h-2 rounded-full bg-black" />
                    )}
                  </div>
                  <Smartphone className="w-5 h-5 text-neutral-800 shrink-0" />
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-neutral-900">
                      UPI
                    </p>
                    <p className="text-[11px] text-neutral-400">
                      Pay with Google Pay, PhonePe, Paytm and more
                    </p>
                  </div>
                </div>
              </label>

              {/* Option 3: Net Banking */}
              <label
                onClick={() => setPaymentMethod('NETBANKING')}
                className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === 'NETBANKING'
                    ? 'border-neutral-900 bg-neutral-50/50 ring-1 ring-neutral-900'
                    : 'border-neutral-200 hover:border-neutral-300'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      paymentMethod === 'NETBANKING' ? 'border-black' : 'border-neutral-300'
                    }`}
                  >
                    {paymentMethod === 'NETBANKING' && (
                      <div className="w-2 h-2 rounded-full bg-black" />
                    )}
                  </div>
                  <Building className="w-5 h-5 text-neutral-800 shrink-0" />
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-neutral-900">
                      Net Banking
                    </p>
                    <p className="text-[11px] text-neutral-400">
                      All major banks supported
                    </p>
                  </div>
                </div>
              </label>
            </div>

            {/* Simulated Payment Notice */}
            <div className="pt-2 text-[11px] text-neutral-400 border-t border-neutral-100 flex items-center justify-between">
              <span>Demo Mode: Mock payment simulation</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSimulationOutcome('SUCCESS')}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                    simulationOutcome === 'SUCCESS' ? 'bg-black text-white' : 'bg-neutral-100 text-neutral-600'
                  }`}
                >
                  Simulate Pass
                </button>
                <button
                  type="button"
                  onClick={() => setSimulationOutcome('FAIL')}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                    simulationOutcome === 'FAIL' ? 'bg-black text-white' : 'bg-neutral-100 text-neutral-600'
                  }`}
                >
                  Simulate Decline
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Space Card & Price Summary */}
        <div className="lg:col-span-5 space-y-6">
          {/* Parking Space Mini Card */}
          <div className="bg-white rounded-2xl border border-neutral-200/90 p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] space-y-3">
            <div className="h-40 rounded-xl overflow-hidden bg-neutral-100 border border-neutral-200/60">
              <img
                src={photoUrl}
                alt={listing?.title || 'Parking Space'}
                className="w-full h-full object-cover"
                onError={(e) => handleImageError(e)}
              />
            </div>

            <div>
              <h3 className="text-base font-bold text-neutral-900">
                {listing?.title || 'Indiranagar Parking'}
              </h3>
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
          </div>

          {/* Price Summary Card */}
          <div className="bg-white rounded-2xl border border-neutral-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.02)] space-y-4">
            <h3 className="text-sm font-bold text-neutral-900 uppercase tracking-tight">
              Price Summary
            </h3>

            <div className="divide-y divide-neutral-100 text-xs sm:text-sm space-y-2.5">
              <div className="flex items-center justify-between text-neutral-600 pt-1">
                <span>Duration</span>
                <span className="font-semibold text-neutral-900">{durationHours} hours</span>
              </div>

              <div className="flex items-center justify-between text-neutral-600 pt-2.5">
                <span>Rate</span>
                <span className="font-semibold text-neutral-900">₹{hourlyRate} / hour</span>
              </div>

              <div className="flex items-center justify-between font-bold text-neutral-900 pt-3 text-base">
                <span>Total Amount</span>
                <span className="text-lg font-black">₹{totalAmount}</span>
              </div>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Pay Button */}
            <button
              type="button"
              disabled={isProcessing || !booking}
              onClick={handlePayAndConfirm}
              className="w-full py-3.5 rounded-full bg-black text-white hover:bg-neutral-800 disabled:bg-neutral-300 font-semibold text-sm transition-all flex items-center justify-center gap-2 group shadow-sm"
            >
              <span>{isProcessing ? 'Processing Transaction...' : 'Pay & Confirm Booking'}</span>
              <span className="transition-transform group-hover:translate-x-0.5">→</span>
            </button>

            {/* Security note */}
            <div className="flex items-center justify-center gap-2 pt-1 text-[11px] text-neutral-500">
              <ShieldCheck className="w-4 h-4 text-neutral-700 shrink-0" />
              <span>
                <strong>Secure Payment:</strong> Your payment is encrypted and protected.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
