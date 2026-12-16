import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import Logo from './common/Logo';
import Badge from './common/Badge';
import {
  Bell,
  Check,
  CheckCheck,
  User,
  LogOut,
  Menu,
  X,
  Compass,
  Building,
  Shield,
  CreditCard,
  Calendar,
  Sparkles,
} from 'lucide-react';

const getNotificationIcon = (type) => {
  switch (type) {
    case 'BOOKING_REQUESTED':
    case 'BOOKING_CONFIRMED':
    case 'BOOKING_COMPLETED':
      return '🅿️';
    case 'BOOKING_REJECTED':
    case 'BOOKING_CANCELLED':
      return '⚠️';
    case 'NEGOTIATION_OFFER':
    case 'NEGOTIATION_COUNTER':
    case 'NEGOTIATION_ACCEPTED':
      return '🤝';
    case 'COMPLAINT_UPDATE':
    case 'COMPLAINT_RESOLVED':
      return '🛡️';
    default:
      return '🔔';
  }
};

const formatTimeAgo = (dateStr) => {
  if (!dateStr) return '';
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
};

export const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, isAuthenticated, role, logout } = useAuth();
  const { isConnected, notifications, unreadCount, markAsRead, markAllAsRead } = useSocket();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  // Close popovers on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      await markAsRead(notif._id);
    }
    setShowNotifications(false);

    if (notif.relatedNegotiation || notif.type?.startsWith('NEGOTIATION')) {
      if (role === 'PROVIDER') {
        navigate('/provider/dashboard');
      } else {
        navigate('/finder/dashboard');
      }
    } else if (notif.relatedBooking || notif.type?.startsWith('BOOKING')) {
      if (role === 'PROVIDER') {
        navigate('/provider/dashboard');
      } else {
        navigate('/finder/bookings');
      }
    }
  };

  const isHome = location.pathname === '/';
  const isPublicInfoPage = ['/features', '/for-renters', '/for-owners', '/how-it-works', '/about'].includes(location.pathname);

  const scrollToSection = (e, sectionId) => {
    e.preventDefault();
    if (isHome) {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      navigate(`/#${sectionId}`);
    }
    setMobileMenuOpen(false);
  };

  const getDashboardLink = () => {
    if (role === 'ADMIN') return '/admin/dashboard';
    if (role === 'PROVIDER') return '/provider/dashboard';
    return '/finder/dashboard';
  };

  // UNIFIED OXI-INSPIRED EDITORIAL NAVBAR FOR EVERY PUBLIC PAGE
  if (true) {
    return (
      <header className="sticky top-0 z-50 w-full bg-[#000000]/95 backdrop-blur-md border-b border-white/10 transition-colors">
        <div className="w-full px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-3">
          {/* Brand Logo (White / Inverted) */}
          <div className="shrink-0">
            <Logo variant="full" size="md" isDark={true} />
          </div>

          {/* Center Navigation Links — Tracked Mono Editorial Style */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-6 min-w-0" aria-label="Primary Navigation">
            {[
              { label: 'Features', path: '/features' },
              { label: 'For Renters', path: '/for-renters' },
              { label: 'For Owners', path: '/for-owners' },
              { label: 'How It Works', path: '/how-it-works' },
              { label: 'About', path: '/about' },
            ].map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`relative py-2 whitespace-nowrap font-mono text-[11px] xl:text-[12px] tracking-[0.06em] uppercase transition-colors focus-visible:ring-white/60 focus-visible:ring-offset-black ${isActive
                    ? 'text-white font-semibold'
                    : 'text-neutral-400 hover:text-white'
                    }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-white" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Section: Auth & Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {isAuthenticated ? (
              <>
                {/* Notification Bell */}
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="relative p-2 rounded-full text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
                    aria-label="Notifications"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-white text-black font-bold text-[10px] flex items-center justify-center">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {/* Dropdown */}
                  {showNotifications && (
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-[#111111] border border-white/10 shadow-2xl p-3 z-50 text-white animate-in fade-in zoom-in-95 duration-100">
                      <div className="flex items-center justify-between pb-2.5 px-2 border-b border-white/10">
                        <span className="text-xs font-bold text-white">Notifications</span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={markAllAsRead}
                            className="text-[11px] font-semibold text-neutral-400 hover:text-white flex items-center gap-1"
                          >
                            <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-80 overflow-y-auto divide-y divide-white/5 mt-1">
                        {notifications.length === 0 ? (
                          <div className="py-8 text-center text-xs text-neutral-400">
                            No notifications yet.
                          </div>
                        ) : (
                          notifications.slice(0, 15).map((notif) => (
                            <div
                              key={notif._id}
                              onClick={() => handleNotificationClick(notif)}
                              className={`p-2.5 rounded-xl cursor-pointer text-left transition-colors flex items-start gap-2.5 ${notif.isRead
                                ? 'hover:bg-white/5 opacity-70'
                                : 'bg-white/10 hover:bg-white/15'
                                }`}
                            >
                              <span className="text-base flex-shrink-0 mt-0.5">
                                {getNotificationIcon(notif.type)}
                              </span>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-white truncate">
                                  {notif.title}
                                </p>
                                <p className="text-[11px] text-neutral-400 line-clamp-2 mt-0.5">
                                  {notif.message}
                                </p>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {['/finder', '/provider', '/admin', '/listings', '/payments', '/checkout', '/booking'].some((prefix) =>
                  location.pathname.startsWith(prefix)
                ) ? (
                  <Link
                    to="/profile"
                    className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-black font-semibold text-xs sm:text-sm hover:bg-neutral-200 transition-all shadow-sm"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Profile</span>
                  </Link>
                ) : (
                  <Link
                    to={getDashboardLink()}
                    className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-black font-semibold text-xs sm:text-sm hover:bg-neutral-200 transition-all shadow-sm"
                  >
                    Dashboard
                  </Link>
                )}
              </>
            ) : (
              <div className="flex items-center gap-3 sm:gap-4">
                <Link
                  to="/login"
                  className="text-xs sm:text-sm font-medium text-neutral-300 hover:text-white transition-colors"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 sm:px-5 sm:py-2.5 rounded-full bg-white text-black hover:bg-neutral-200 font-semibold text-xs sm:text-sm transition-all flex items-center gap-1.5 group shadow-sm"
                >
                  <span>Get Started</span>
                  <span className="transition-transform group-hover:translate-x-0.5">→</span>
                </Link>
              </div>
            )}

            {/* Mobile Menu Toggle Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-neutral-300 hover:text-white hover:bg-white/10"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-white/10 bg-[#000000] px-4 pt-3 pb-6 space-y-2 text-white">
            <Link
              to="/features"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-medium text-neutral-300 hover:text-white hover:bg-white/10"
            >
              Features
            </Link>
            <Link
              to="/for-renters"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-medium text-neutral-300 hover:text-white hover:bg-white/10"
            >
              For Renters
            </Link>
            <Link
              to="/for-owners"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-medium text-neutral-300 hover:text-white hover:bg-white/10"
            >
              For Owners
            </Link>
            <Link
              to="/how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-medium text-neutral-300 hover:text-white hover:bg-white/10"
            >
              How It Works
            </Link>
            <Link
              to="/about"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-medium text-neutral-300 hover:text-white hover:bg-white/10"
            >
              About
            </Link>

            <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
              {isAuthenticated ? (
                <Link
                  to={getDashboardLink()}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 rounded-full bg-white text-black font-semibold text-sm"
                >
                  Dashboard ({role})
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center py-2 rounded-xl text-sm font-medium text-neutral-300 hover:text-white"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center py-2.5 rounded-full bg-white text-black font-semibold text-sm"
                  >
                    Get Started →
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>
    );
  }

  // PUBLIC INFORMATIONAL PAGES WHITE NAVBAR (Matching Reference Images)
  if (isPublicInfoPage) {
    const navItems = [
      { label: 'Features', path: '/features' },
      { label: 'For Renters', path: '/for-renters' },
      { label: 'For Owners', path: '/for-owners' },
      { label: 'How It Works', path: '/how-it-works' },
      { label: 'About', path: '/about' },
    ];

    return (
      <header className="sticky top-0 z-50 bg-white border-b border-neutral-200 transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
          {/* Brand Logo (Black / Regular) */}
          <Logo variant="full" size="md" isDark={false} />

          {/* Center Navigation Links with Active Indicator */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-3">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`px-3 py-1.5 text-xs lg:text-sm transition-all ${isActive
                    ? 'text-black font-bold border-b-2 border-black pb-1'
                    : 'text-neutral-600 hover:text-black font-medium'
                    }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Section: Auth & Actions */}
          <div className="flex items-center gap-2 sm:gap-4">
            {isAuthenticated ? (
              <>
                {/* Notification Bell */}
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="relative p-2 rounded-full text-neutral-600 hover:text-black hover:bg-neutral-100 transition-colors"
                    aria-label="Notifications"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-black text-white font-bold text-[10px] flex items-center justify-center">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {/* Dropdown */}
                  {showNotifications && (
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-neutral-200 shadow-2xl p-3 z-50 text-neutral-900 animate-in fade-in zoom-in-95 duration-100">
                      <div className="flex items-center justify-between pb-2.5 px-2 border-b border-neutral-100">
                        <span className="text-xs font-bold text-neutral-900">Notifications</span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={markAllAsRead}
                            className="text-[11px] font-semibold text-neutral-500 hover:text-black flex items-center gap-1"
                          >
                            <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-80 overflow-y-auto divide-y divide-neutral-100 mt-1">
                        {notifications.length === 0 ? (
                          <div className="py-8 text-center text-xs text-neutral-400">
                            No notifications yet.
                          </div>
                        ) : (
                          notifications.slice(0, 15).map((notif) => (
                            <div
                              key={notif._id}
                              onClick={() => handleNotificationClick(notif)}
                              className={`p-2.5 rounded-xl cursor-pointer text-left transition-colors flex items-start gap-2.5 ${notif.isRead
                                ? 'hover:bg-neutral-50 opacity-70'
                                : 'bg-neutral-50 hover:bg-neutral-100'
                                }`}
                            >
                              <span className="text-base flex-shrink-0 mt-0.5">
                                {getNotificationIcon(notif.type)}
                              </span>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-neutral-900 truncate">
                                  {notif.title}
                                </p>
                                <p className="text-[11px] text-neutral-500 line-clamp-2 mt-0.5">
                                  {notif.message}
                                </p>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <Link
                  to={getDashboardLink()}
                  className="hidden sm:inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-black text-white font-semibold text-xs sm:text-sm hover:bg-neutral-800 transition-all shadow-sm"
                >
                  Dashboard
                </Link>
              </>
            ) : (
              <div className="flex items-center gap-3 sm:gap-4">
                <Link
                  to="/login"
                  className="text-xs sm:text-sm font-semibold text-neutral-700 hover:text-black transition-colors"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="px-5 py-2.5 rounded-full bg-black text-white hover:bg-neutral-800 font-semibold text-xs sm:text-sm transition-all flex items-center gap-1.5 group shadow-sm"
                >
                  <span>Get Started</span>
                  <span className="transition-transform group-hover:translate-x-0.5">→</span>
                </Link>
              </div>
            )}

            {/* Mobile Menu Toggle Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl text-neutral-700 hover:text-black hover:bg-neutral-100"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-neutral-200 bg-white px-4 pt-3 pb-6 space-y-2">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-3 py-2 rounded-xl text-sm font-medium transition-colors ${isActive
                    ? 'bg-neutral-100 text-black font-bold'
                    : 'text-neutral-600 hover:text-black hover:bg-neutral-50'
                    }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <div className="pt-3 border-t border-neutral-200 flex flex-col gap-2">
              {isAuthenticated ? (
                <Link
                  to={getDashboardLink()}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 rounded-full bg-black text-white font-semibold text-sm"
                >
                  Dashboard ({role})
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center py-2 rounded-xl text-sm font-semibold text-neutral-700 hover:text-black"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center py-2.5 rounded-full bg-black text-white font-semibold text-sm"
                  >
                    Get Started →
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-surface-border transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Logo variant="full" size="md" />

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-1 sm:gap-2">
          <Link
            to="/"
            className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${location.pathname === '/'
              ? 'text-brand-500 bg-brand-50'
              : 'text-content-secondary hover:text-content-primary hover:bg-surface-secondary'
              }`}
          >
            Home
          </Link>
          <Link
            to="/listings"
            className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${location.pathname === '/listings'
              ? 'text-brand-500 bg-brand-50'
              : 'text-content-secondary hover:text-content-primary hover:bg-surface-secondary'
              }`}
          >
            Find Parking
          </Link>

          {isAuthenticated && (
            <Link
              to={getDashboardLink()}
              className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${location.pathname.includes('dashboard')
                ? 'text-brand-500 bg-brand-50'
                : 'text-content-secondary hover:text-content-primary hover:bg-surface-secondary'
                }`}
            >
              Dashboard
            </Link>
          )}

          {isAuthenticated && role === 'FINDER' && (
            <Link
              to="/finder/bookings"
              className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${location.pathname === '/finder/bookings'
                ? 'text-brand-500 bg-brand-50'
                : 'text-content-secondary hover:text-content-primary hover:bg-surface-secondary'
                }`}
            >
              My Bookings
            </Link>
          )}
        </nav>

        {/* Right Section: Auth & Notifications */}
        <div className="flex items-center gap-2 sm:gap-3">
          {isAuthenticated ? (
            <>
              {/* Notification Bell */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="relative p-2 rounded-xl text-content-secondary hover:text-content-primary hover:bg-surface-secondary transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-brand-500 text-white font-bold text-[10px] flex items-center justify-center ring-2 ring-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {/* Notifications Dropdown */}
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-surface-border shadow-elevated p-3 z-50 animate-in fade-in zoom-in-95 duration-100">
                    <div className="flex items-center justify-between pb-2.5 px-2 border-b border-surface-border">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-content-primary">Notifications</span>
                        {unreadCount > 0 && (
                          <Badge variant="success" size="sm">
                            {unreadCount} new
                          </Badge>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllAsRead}
                          className="text-[11px] font-semibold text-brand-500 hover:text-brand-600 flex items-center gap-1"
                        >
                          <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-surface-border/60 mt-1">
                      {notifications.length === 0 ? (
                        <div className="py-8 text-center text-xs text-content-secondary">
                          No notifications yet.
                        </div>
                      ) : (
                        notifications.slice(0, 15).map((notif) => (
                          <div
                            key={notif._id}
                            onClick={() => handleNotificationClick(notif)}
                            className={`p-2.5 rounded-xl cursor-pointer text-left transition-colors flex items-start gap-2.5 ${notif.isRead
                              ? 'hover:bg-surface-secondary opacity-75'
                              : 'bg-brand-50/60 hover:bg-brand-100/60'
                              }`}
                          >
                            <span className="text-base flex-shrink-0 mt-0.5">
                              {getNotificationIcon(notif.type)}
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-content-primary truncate">
                                {notif.title}
                              </p>
                              <p className="text-[11px] text-content-secondary line-clamp-2 mt-0.5">
                                {notif.message}
                              </p>
                              <span className="text-[10px] text-content-muted mt-1 block">
                                {formatTimeAgo(notif.createdAt)}
                              </span>
                            </div>
                            {!notif.isRead && (
                              <span className="w-2 h-2 rounded-full bg-brand-500 flex-shrink-0 mt-1.5" />
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Profile Menu */}
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-2xl hover:bg-surface-secondary border border-transparent hover:border-surface-border transition-all"
                >
                  <div className="w-8 h-8 rounded-xl bg-brand-100 text-brand-dark flex items-center justify-center font-bold text-xs">
                    {currentUser?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <div className="hidden sm:block text-left leading-none">
                    <span className="block text-xs font-bold text-content-primary truncate max-w-[110px]">
                      {currentUser?.name}
                    </span>
                    <span className="text-[10px] font-semibold text-brand-500">
                      {currentUser?.role}
                    </span>
                  </div>
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-surface-border shadow-elevated p-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-3 py-2 border-b border-surface-border mb-1">
                      <p className="text-xs font-bold text-content-primary truncate">
                        {currentUser?.name}
                      </p>
                      <p className="text-[11px] text-content-secondary truncate">
                        {currentUser?.email}
                      </p>
                      <Badge variant="success" size="sm" className="mt-1.5">
                        {currentUser?.role}
                      </Badge>
                    </div>

                    <Link
                      to={getDashboardLink()}
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-content-primary hover:bg-surface-secondary transition-colors"
                    >
                      <Building className="w-4 h-4 text-brand-500" />
                      Dashboard
                    </Link>

                    {role === 'FINDER' && (
                      <>
                        <Link
                          to="/finder/bookings"
                          onClick={() => setShowUserMenu(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-content-primary hover:bg-surface-secondary transition-colors"
                        >
                          <Calendar className="w-4 h-4 text-brand-500" />
                          My Bookings
                        </Link>
                        <Link
                          to="/payments/my"
                          onClick={() => setShowUserMenu(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-content-primary hover:bg-surface-secondary transition-colors"
                        >
                          <CreditCard className="w-4 h-4 text-brand-500" />
                          Payment Records
                        </Link>
                      </>
                    )}

                    <Link
                      to="/profile"
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-content-primary hover:bg-surface-secondary transition-colors"
                    >
                      <User className="w-4 h-4 text-content-secondary" />
                      My Profile
                    </Link>

                    <div className="pt-1 mt-1 border-t border-surface-border">
                      <button
                        type="button"
                        onClick={() => {
                          setShowUserMenu(false);
                          logout();
                          navigate('/login');
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                to="/login"
                className="px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold text-content-primary hover:text-brand-500 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold rounded-xl bg-brand-500 hover:bg-brand-600 text-white shadow-sm hover:shadow transition-all"
              >
                Get Started
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl text-content-secondary hover:text-content-primary hover:bg-surface-secondary"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-surface-border bg-white px-4 pt-3 pb-6 space-y-2 animate-in slide-in-from-top-2 duration-150">
          <Link
            to="/"
            className="block px-3 py-2 rounded-xl text-sm font-semibold text-content-primary hover:bg-surface-secondary"
          >
            Home
          </Link>
          <Link
            to="/listings"
            className="block px-3 py-2 rounded-xl text-sm font-semibold text-content-primary hover:bg-surface-secondary"
          >
            Find Parking
          </Link>

          {isAuthenticated ? (
            <>
              <Link
                to={getDashboardLink()}
                className="block px-3 py-2 rounded-xl text-sm font-semibold text-brand-600 bg-brand-50"
              >
                Dashboard ({role})
              </Link>
              {role === 'FINDER' && (
                <>
                  <Link
                    to="/finder/bookings"
                    className="block px-3 py-2 rounded-xl text-sm font-semibold text-content-primary hover:bg-surface-secondary"
                  >
                    My Bookings
                  </Link>
                  <Link
                    to="/payments/my"
                    className="block px-3 py-2 rounded-xl text-sm font-semibold text-content-primary hover:bg-surface-secondary"
                  >
                    Payment History
                  </Link>
                </>
              )}
              <Link
                to="/profile"
                className="block px-3 py-2 rounded-xl text-sm font-semibold text-content-primary hover:bg-surface-secondary"
              >
                Account Profile
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50"
              >
                Sign Out
              </button>
            </>
          ) : (
            <div className="pt-2 grid grid-cols-2 gap-2">
              <Link
                to="/login"
                className="text-center py-2 text-xs font-bold rounded-xl border border-surface-border text-content-primary"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="text-center py-2 text-xs font-bold rounded-xl bg-brand-500 text-white"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;
