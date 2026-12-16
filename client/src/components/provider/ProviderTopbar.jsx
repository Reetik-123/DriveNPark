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
} from 'lucide-react';

export const ProviderTopbar = ({ onOpenMobileMenu }) => {
  const navigate = useNavigate();
  const { currentUser, isAuthenticated, logout } = useAuth();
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
    : 'H';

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
                <span className="text-xs font-bold text-neutral-900">Host Notifications</span>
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
                    No new notifications.
                  </div>
                ) : (
                  notifications.slice(0, 15).map((notif) => (
                    <div
                      key={notif._id}
                      onClick={() => {
                        if (!notif.isRead) markAsRead(notif._id);
                        setShowNotifications(false);
                      }}
                      className="p-2.5 rounded-xl cursor-pointer text-left hover:bg-neutral-50 transition-colors"
                    >
                      <p className="text-xs font-semibold text-neutral-900 truncate">
                        {notif.title}
                      </p>
                      <p className="text-[11px] text-neutral-500 line-clamp-2 mt-0.5">
                        {notif.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2.5 p-1 pr-2.5 rounded-full hover:bg-white/10 focus-visible:ring-white/60 focus-visible:ring-offset-black transition-colors"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white text-black font-bold text-xs sm:text-sm flex items-center justify-center shrink-0">
              {userInitial}
            </div>

            <div className="hidden sm:flex flex-col text-left leading-tight">
              <span className="text-xs sm:text-sm font-semibold text-white">
                {currentUser?.name || 'Host'}
              </span>
              <span className="text-[10px] sm:text-[11px] text-neutral-400 font-medium capitalize">
                Owner
              </span>
            </div>

            <ChevronDown className="w-3.5 h-3.5 text-neutral-400 stroke-[2.5]" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-48 rounded-2xl bg-white border border-neutral-200 shadow-xl py-2 z-50 text-neutral-800 animate-in fade-in zoom-in-95 duration-100">
              <Link
                to="/profile"
                onClick={() => setShowUserMenu(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-neutral-700 hover:text-black hover:bg-neutral-50 transition-colors"
              >
                <User className="w-4 h-4 text-neutral-500" />
                <span>My Profile</span>
              </Link>

              <Link
                to="/settings"
                onClick={() => setShowUserMenu(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-neutral-700 hover:text-black hover:bg-neutral-50 transition-colors"
              >
                <Settings className="w-4 h-4 text-neutral-500" />
                <span>Settings</span>
              </Link>

              <div className="my-1 border-t border-neutral-100" />

              <button
                type="button"
                onClick={() => {
                  setShowUserMenu(false);
                  logout();
                  navigate('/login');
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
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

export default ProviderTopbar;

