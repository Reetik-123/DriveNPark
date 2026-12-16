import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import StatisticsCard from '../../components/renter/StatisticsCard';
import BookingStatusBadge from '../../components/renter/BookingStatusBadge';
import EmptyState from '../../components/renter/EmptyState';
import {
  Calendar,
  Clock,
  CheckCircle2,
  Tag,
  Search,
  MapPin,
  Map,
  Bookmark,
  CreditCard,
  User,
  ArrowRight,
  ChevronRight,
  Car,
} from 'lucide-react';

export const FinderDashboardPage = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const [bookings, setBookings] = useState([]);
  const [negotiations, setNegotiations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let isMounted = true;
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const [bookingsRes, negRes] = await Promise.all([
          api.get('/bookings/my').catch(() => ({ data: { bookings: [] } })),
          api.get('/negotiations/my').catch(() => ({ data: { negotiations: [] } })),
        ]);

        if (isMounted) {
          setBookings(bookingsRes.data.bookings || []);
          setNegotiations(negRes.data.negotiations || []);
        }
      } catch (err) {
        console.warn('Could not load renter dashboard data:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchDashboardData();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/listings?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/listings');
    }
  };

  // Metrics
  const totalBookings = bookings.length;
  const activeUpcoming = bookings.filter((b) =>
    ['CONFIRMED', 'REQUESTED'].includes(b.status)
  ).length;
  const completedTrips = bookings.filter((b) => b.status === 'COMPLETED').length;
  const activeOffers = negotiations.filter((n) =>
    ['PENDING', 'COUNTERED'].includes(n.status)
  ).length;

  const recentBookings = bookings.slice(0, 4);

  return (
    <div className="py-6 sm:py-8 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 min-w-0">
      {/* Dark OXI-Inspired Editorial Command Hero */}
      <section className="bg-[#0A0A0A] text-white rounded-2xl sm:rounded-3xl p-5 sm:p-7 lg:p-8 border border-white/10 space-y-6">
        <div className="space-y-2">
          <span className="eyebrow text-neutral-400 block">
            FINDER // 01 — COMMAND
          </span>
          <h1 className="display-page font-bold text-white">
            Welcome back, {currentUser?.name || 'Driver'}.
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 max-w-2xl">
            Find parking, manage your bookings, and keep track of your activity.
          </p>
        </div>

        {/* Integrated High-Contrast Search Bar */}
        <form onSubmit={handleSearch} className="relative">
          <div className="flex items-center bg-white rounded-2xl p-2 transition-all focus-within:ring-2 focus-within:ring-white/40">
            <div className="pl-3 sm:pl-4 text-neutral-400 shrink-0">
              <MapPin className="w-5 h-5 text-neutral-500" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find parking by area, city or landmark..."
              className="w-full px-3 sm:px-4 py-2 text-xs sm:text-sm text-neutral-900 bg-transparent placeholder-neutral-400 focus:outline-none"
            />
            <button
              type="submit"
              className="px-5 py-2.5 sm:px-6 sm:py-3 rounded-xl bg-black text-white hover:bg-neutral-800 font-semibold text-xs sm:text-sm transition-all flex items-center gap-2 shrink-0"
            >
              <Search className="w-4 h-4 stroke-[2.2]" />
              <span className="hidden sm:inline">Find Parking</span>
            </button>
          </div>
        </form>

        {/* 4-Column Hairline KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/15 border-t border-white/15 pt-6 gap-y-4 sm:gap-y-0">
          {[
            { label: 'Total Bookings', value: totalBookings, sub: 'Lifetime reservations' },
            { label: 'Active / Upcoming', value: activeUpcoming, sub: 'Confirmed or pending' },
            { label: 'Completed Trips', value: completedTrips, sub: 'Eligible for review' },
            { label: 'Price Offers', value: activeOffers, sub: 'Pending host response' },
          ].map((stat, i) => (
            <div key={stat.label} className={`${i > 0 ? 'sm:pl-6' : ''} pr-4`}>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-400 block">
                {stat.label}
              </span>
              <div className="display-kpi font-bold text-white mt-2">{stat.value}</div>
              <p className="text-[11px] text-neutral-500 mt-1">{stat.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Two-Column Section: Recent Bookings & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left (8 cols): Recent Bookings */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-neutral-900">
              Recent Bookings
            </h2>
            <Link
              to="/finder/bookings"
              className="text-xs sm:text-sm font-semibold text-neutral-700 hover:text-black flex items-center gap-1 transition-colors group"
            >
              <span>View All</span>
              <span className="transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl border border-neutral-200/80 p-8 text-center text-xs text-neutral-400 animate-pulse">
              Loading recent bookings...
            </div>
          ) : recentBookings.length === 0 ? (
            <EmptyState
              icon={Car}
              title="No bookings yet"
              description="You haven't made any parking reservations yet. Find a space near you and book instantly."
              actionText="Find Parking Spaces"
              onAction={() => navigate('/listings')}
            />
          ) : (
            <div className="space-y-3">
              {recentBookings.map((b) => {
                const title = b.listing?.title || 'Parking Space';
                const city = b.listing?.location?.city || b.listing?.location?.address || 'Urban Space';
                const dateStr = b.startTime
                  ? new Date(b.startTime).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })
                  : 'Flexible';

                return (
                  <div
                    key={b._id}
                    onClick={() => navigate('/finder/bookings')}
                    className="bg-white rounded-2xl border border-neutral-200/80 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:border-neutral-400 transition-all shadow-[0_1px_2px_rgba(0,0,0,0.02)] group"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center shrink-0 text-neutral-700 border border-neutral-200/60">
                        <Car className="w-5 h-5 stroke-[1.75]" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-neutral-900 group-hover:text-black transition-colors">
                          {title}
                        </h4>
                        <p className="text-xs text-neutral-500 mt-0.5">{city}</p>
                        <p className="text-[11px] text-neutral-400 mt-1">
                          {dateStr} • {b.spotsRequested || 1} spot(s)
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-3 sm:pt-0 border-neutral-100">
                      <div className="text-left sm:text-right">
                        <div className="text-sm font-bold text-neutral-900">
                          ₹{b.totalPrice || 0}
                        </div>
                        <div className="mt-1">
                          <BookingStatusBadge status={b.status} />
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-neutral-400 group-hover:text-black transition-transform group-hover:translate-x-0.5 shrink-0" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right (4 cols): Quick Actions */}
        <div className="lg:col-span-4 space-y-4">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-neutral-900">
            Quick Actions
          </h2>

          <div className="bg-white rounded-2xl border border-neutral-200/90 divide-y divide-neutral-100 shadow-[0_1px_2px_rgba(0,0,0,0.02)] overflow-hidden">
            <Link
              to="/listings?view=map"
              className="flex items-center justify-between p-4 hover:bg-neutral-50 transition-colors group"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center text-neutral-800">
                  <Map className="w-4 h-4 stroke-[2]" />
                </div>
                <span className="text-xs sm:text-sm font-semibold text-neutral-900">
                  Browse Interactive Map
                </span>
              </div>
              <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:text-black group-hover:translate-x-0.5 transition-all" />
            </Link>

            <Link
              to="/finder/saved"
              className="flex items-center justify-between p-4 hover:bg-neutral-50 transition-colors group"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center text-neutral-800">
                  <Bookmark className="w-4 h-4 stroke-[2]" />
                </div>
                <span className="text-xs sm:text-sm font-semibold text-neutral-900">
                  View Saved Spaces
                </span>
              </div>
              <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:text-black group-hover:translate-x-0.5 transition-all" />
            </Link>

            <Link
              to="/payments"
              className="flex items-center justify-between p-4 hover:bg-neutral-50 transition-colors group"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center text-neutral-800">
                  <CreditCard className="w-4 h-4 stroke-[2]" />
                </div>
                <span className="text-xs sm:text-sm font-semibold text-neutral-900">
                  Payment History
                </span>
              </div>
              <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:text-black group-hover:translate-x-0.5 transition-all" />
            </Link>

            <Link
              to="/profile"
              className="flex items-center justify-between p-4 hover:bg-neutral-50 transition-colors group"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center text-neutral-800">
                  <User className="w-4 h-4 stroke-[2]" />
                </div>
                <span className="text-xs sm:text-sm font-semibold text-neutral-900">
                  Manage Profile
                </span>
              </div>
              <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:text-black group-hover:translate-x-0.5 transition-all" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FinderDashboardPage;
