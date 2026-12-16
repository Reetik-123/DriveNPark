import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import Logo from '../common/Logo';
import {
  Home,
  Search,
  Calendar,
  Bookmark,
  CreditCard,
  User,
  Settings,
  HelpCircle,
  X,
} from 'lucide-react';

export const RenterSidebar = ({ isOpen, onClose }) => {
  const primaryNav = [
    { label: 'Dashboard', path: '/finder/dashboard', icon: Home },
    { label: 'Find Parking', path: '/listings', icon: Search },
    { label: 'My Bookings', path: '/finder/bookings', icon: Calendar },
    { label: 'Saved Spaces', path: '/finder/saved', icon: Bookmark },
    { label: 'Payments', path: '/payments', icon: CreditCard },
  ];

  const secondaryNav = [
    { label: 'Profile', path: '/profile', icon: User },
    { label: 'Settings', path: '/settings', icon: Settings },
    { label: 'Help & Support', path: '/how-it-works', icon: HelpCircle },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white text-neutral-900 p-4 select-none">
      {/* FINDER Role Section & Mobile Close */}
      <div className="mb-3 px-1 flex items-center justify-between">
        <span className="font-mono text-[10px] font-semibold tracking-[0.18em] text-neutral-400 uppercase">
          FINDER // 01
        </span>
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          {onClose && (
            <button
              onClick={onClose}
              className="lg:hidden p-1 rounded-lg text-neutral-500 hover:text-black hover:bg-neutral-100"
              aria-label="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Primary Navigation */}
      <nav className="space-y-1" aria-label="Finder Navigation">
        {primaryNav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition-all ${
                  isActive
                    ? 'bg-neutral-900 text-white font-semibold shadow-sm'
                    : 'text-neutral-600 hover:text-black hover:bg-neutral-100'
                }`
              }
            >
              <Icon className="w-4 h-4 stroke-[2]" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Divider */}
      <div className="my-5 border-t border-neutral-200" />

      {/* Secondary Navigation */}
      <nav className="space-y-1">
        {secondaryNav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all ${
                  isActive
                    ? 'bg-black text-white font-semibold shadow-sm'
                    : 'text-neutral-600 hover:text-black hover:bg-neutral-100'
                }`
              }
            >
              <Icon className="w-4 h-4 stroke-[2]" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Tagline */}
      <div className="mt-auto pt-6 border-t border-neutral-100">
        <p className="text-xs font-medium text-neutral-900 leading-snug">
          Find parking<br />anywhere, anytime.
        </p>
        <div className="w-4 h-0.5 bg-neutral-900 mt-2 rounded-full" />
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex flex-col w-56 xl:w-60 border-r border-neutral-200 bg-white shrink-0 sticky top-16 sm:top-[72px] h-[calc(100vh-4rem)] sm:h-[calc(100vh-4.5rem)] overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={onClose}
          />
          <div className="relative w-64 max-w-xs h-full bg-white shadow-2xl z-10 flex flex-col">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};

export default RenterSidebar;

