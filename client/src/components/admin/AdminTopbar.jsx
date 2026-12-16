import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import {
  Bell,
  ChevronDown,
  User,
  Settings,
  LogOut,
  Menu,
  ShieldAlert,
  CheckCheck,
} from 'lucide-react';

const TAB_LABELS = {
  overview: 'Dashboard',
  listings: 'Listings Moderation',
  documents: 'Provider Verification',
  users: 'User Management',
  complaints: 'Complaints & Disputes',
  payments: 'Payments & Refunds',
  reports: 'Reports & Analytics',
  audit: 'Audit Logs',
};

export const AdminTopbar = ({ onOpenMobileMenu, activeTab = 'overview' }) => {
  const navigate = useNavigate();
  const { currentUser, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useSocket();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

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

  const userInitial = currentUser?.name
    ? currentUser.name.trim().charAt(0).toUpperCase()
    : 'A';

  const activeLabel = TAB_LABELS[activeTab] || 'Dashboard';

  return (
    <header
      className="sticky top-0 z-40 h-16 px-4 sm:px-8 flex items-center justify-between border-b border-[#E2E8F0]"
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.85)',
        backdropFilter: 'blur(12px)',
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {/* Left: Mobile Hamburger + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav className="flex items-center gap-2 text-xs sm:text-[13px] truncate" aria-label="Breadcrumb">
          <span className="text-[#94A3B8] font-medium hidden sm:inline">Admin Console</span>
          <span className="text-[#CBD5E1] hidden sm:inline">/</span>
          <span className="text-[#0F172A] font-semibold truncate">{activeLabel}</span>
        </nav>
      </div>

      {/* Right: Superadmin Pill, Notifications & Profile */}
      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] text-[11px] font-semibold text-[#4F46E5]">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Superadmin</span>
        </div>

        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-full text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-[18px] h-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#4F46E5] ring-2 ring-white" />
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-[#E2E8F0] shadow-xl p-3 z-50 text-[#0F172A]">
              <div className="flex items-center justify-between pb-2.5 px-2 border-b border-[#F1F5F9]">
                <span className="text-xs font-bold text-[#0F172A]">Admin Alerts</span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    className="text-[11px] font-semibold text-[#4F46E5] hover:text-[#4338CA] flex items-center gap-1"
                  >
                    <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-[#F1F5F9] mt-1">
                {notifications.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#94A3B8]">
                    No new admin alerts.
                  </div>
                ) : (
                  notifications.slice(0, 15).map((notif) => (
                    <div
                      key={notif._id}
                      onClick={() => {
                        if (!notif.isRead) markAsRead(notif._id);
                        setShowNotifications(false);
                      }}
                      className={`p-2.5 rounded-xl cursor-pointer text-left hover:bg-[#F8FAFC] transition-colors ${
                        !notif.isRead ? 'bg-[#EEF2FF]/60' : ''
                      }`}
                    >
                      <p className="text-xs font-semibold text-[#0F172A] truncate">
                        {notif.title || 'Platform Notification'}
                      </p>
                      <p className="text-[11px] text-[#475569] mt-0.5 line-clamp-2">
                        {notif.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2.5 py-1 pl-1 pr-2.5 rounded-full border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] text-[#4F46E5] font-bold text-xs flex items-center justify-center shrink-0">
              {userInitial}
            </div>
            <span className="hidden sm:inline text-xs font-semibold text-[#0F172A] max-w-[120px] truncate">
              {currentUser?.name || 'Admin'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8]" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-48 rounded-2xl bg-white border border-[#E2E8F0] shadow-xl py-2 z-50 text-[#0F172A]">
              <Link
                to="/profile"
                onClick={() => setShowUserMenu(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
              >
                <User className="w-4 h-4 text-[#64748B]" />
                <span>My Profile</span>
              </Link>
              <Link
                to="/settings"
                onClick={() => setShowUserMenu(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
              >
                <Settings className="w-4 h-4 text-[#64748B]" />
                <span>Settings</span>
              </Link>
              <div className="my-1 border-t border-[#F1F5F9]" />
              <button
                type="button"
                onClick={() => {
                  setShowUserMenu(false);
                  logout();
                  navigate('/login');
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors text-left"
              >
                <LogOut className="w-4 h-4 text-red-500" />
                <span>Log Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default AdminTopbar;
