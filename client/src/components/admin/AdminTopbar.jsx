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
  CheckCheck,
  ShieldAlert,
} from 'lucide-react';

export const AdminTopbar = ({ onOpenMobileMenu }) => {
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

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-neutral-200 h-16 sm:h-20 px-4 sm:px-8 flex items-center justify-between">
      {/* Mobile Drawer Trigger */}
      <button
        type="button"
        onClick={onOpenMobileMenu}
        className="lg:hidden p-2 rounded-xl text-neutral-600 hover:text-black hover:bg-neutral-100 transition-colors"
        aria-label="Open navigation"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Admin Indicator */}
      <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-100 border border-neutral-200 text-xs font-semibold text-neutral-700">
        <ShieldAlert className="w-3.5 h-3.5 text-neutral-900" />
        <span>DriveNPark Superadmin Mode</span>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-4 sm:gap-6 ml-auto">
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
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-black text-white font-bold text-[10px] flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-neutral-200 shadow-2xl p-3 z-50 text-neutral-900 animate-in fade-in zoom-in-95 duration-100">
              <div className="flex items-center justify-between pb-2.5 px-2 border-b border-neutral-100">
                <span className="text-xs font-bold text-neutral-900">Admin Alerts</span>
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
                      className={`p-2.5 text-xs rounded-xl cursor-pointer hover:bg-neutral-50 transition ${!notif.isRead ? 'bg-neutral-50 font-medium' : 'text-neutral-600'
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-neutral-900 truncate">
                          {notif.title || 'Platform Notification'}
                        </span>
                        <span className="text-[10px] text-neutral-400 shrink-0">
                          {new Date(notif.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-500 mt-0.5 line-clamp-2">
                        {notif.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Pill & Dropdown */}
        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-3 p-1 pr-2.5 rounded-full hover:bg-white/10 focus-visible:ring-white/60 focus-visible:ring-offset-black transition-colors"
          >
            <div className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center font-bold text-xs shadow-sm">
              {userInitial}
            </div>
            <div className="hidden sm:block text-left text-xs">
              <div className="font-bold text-white">
                {currentUser?.name || 'Administrator'}
              </div>
              <div className="text-[10px] text-neutral-400 font-medium capitalize">
                Admin
              </div>
            </div>
            <ChevronDown className="w-4 h-4 text-neutral-400 hidden sm:block" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-neutral-200 shadow-2xl p-2 z-50 text-neutral-900 animate-in fade-in zoom-in-95 duration-100">
              <div className="px-3 py-2 border-b border-neutral-100">
                <p className="text-xs font-bold text-neutral-900 truncate">
                  {currentUser?.name || 'Administrator'}
                </p>
                <p className="text-[11px] text-neutral-500 truncate">{currentUser?.email}</p>
              </div>

              <div className="py-1">
                <Link
                  to="/profile"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-neutral-700 hover:text-black hover:bg-neutral-100 rounded-xl transition"
                >
                  <User className="w-4 h-4 text-neutral-400" />
                  <span>My Profile</span>
                </Link>

                <Link
                  to="/settings"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-neutral-700 hover:text-black hover:bg-neutral-100 rounded-xl transition"
                >
                  <Settings className="w-4 h-4 text-neutral-400" />
                  <span>Account Settings</span>
                </Link>
              </div>

              <div className="pt-1 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(false);
                    logout();
                    navigate('/login');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-xl transition text-left"
                >
                  <LogOut className="w-4 h-4 text-red-500" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default AdminTopbar;

