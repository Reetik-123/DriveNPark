import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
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
  const navigate = useNavigate();
  const { role } = useAuth();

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
    { label: 'Help & Support', path: '/help', icon: HelpCircle },
  ];

  const sidebarContent = (
    <div
      className="flex flex-col h-full bg-[#FFFFFF] text-[#0F172A] p-5 select-none"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      {/* Top: DriveNPark Cobalt Logo Mark + Mobile Close */}
      <div className="flex items-center justify-between gap-2">
        <Link to="/" onClick={onClose} className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-[10px] bg-[#2563EB] text-white flex items-center justify-center font-extrabold text-base shadow-sm shrink-0">
            P
          </div>
          <div className="flex flex-col leading-tight">
            <span
              className="text-[15px] font-bold tracking-[-0.02em] text-[#0F172A]"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              DriveNPark
            </span>
            <span className="text-[10px] font-semibold tracking-[0.14em] text-[#94A3B8] uppercase">
              SMART MOBILITY
            </span>
          </div>
        </Link>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Mode Segmented Toggle */}
      <div className="mt-5 p-1 rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] grid grid-cols-2 gap-1">
        <button
          type="button"
          className="py-1.5 px-2.5 rounded-lg bg-[#FFFFFF] text-[#0F172A] font-semibold text-xs shadow-xs transition-all"
        >
          Driver Mode
        </button>
        <button
          type="button"
          onClick={() => {
            if (onClose) onClose();
            navigate(role === 'PROVIDER' ? '/provider/dashboard' : '/for-owners');
          }}
          className="py-1.5 px-2.5 rounded-lg text-[#475569] hover:text-[#0F172A] font-medium text-xs transition-all"
        >
          Host Mode
        </button>
      </div>

      {/* Group 1: FINDER CONSOLE */}
      <div className="mt-6 mb-2 px-2">
        <span className="text-[10px] font-bold tracking-[0.14em] text-[#94A3B8] uppercase">
          FINDER CONSOLE
        </span>
      </div>

      <nav className="space-y-1" aria-label="Finder Navigation">
        {primaryNav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-[13px] transition-all ${
                  isActive
                    ? 'bg-[#EFF6FF] text-[#2563EB] font-semibold'
                    : 'text-[#475569] font-medium hover:text-[#0F172A] hover:bg-[#F8FAFC]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#2563EB] stroke-[2.2]' : 'text-[#64748B] stroke-[1.9]'
                    }`}
                  />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Divider */}
      <div className="my-5 border-t border-[#E2E8F0]" />

      {/* Group 2: ACCOUNT */}
      <div className="mb-2 px-2">
        <span className="text-[10px] font-bold tracking-[0.14em] text-[#94A3B8] uppercase">
          ACCOUNT
        </span>
      </div>

      <nav className="space-y-1" aria-label="Account Navigation">
        {secondaryNav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-[13px] transition-all ${
                  isActive
                    ? 'bg-[#EFF6FF] text-[#2563EB] font-semibold'
                    : 'text-[#475569] font-medium hover:text-[#0F172A] hover:bg-[#F8FAFC]'
                }`
              }
            >
              <Icon className="w-4 h-4 text-[#64748B] stroke-[1.9] shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Footer Card */}
      <div className="mt-auto pt-5">
        <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
          <p className="text-xs font-medium text-[#475569] leading-relaxed">
            Find parking anywhere, anytime.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex flex-col w-64 border-r border-[#E2E8F0] bg-[#FFFFFF] shrink-0 sticky top-0 h-screen overflow-y-auto">
        {sidebarContent}
      </aside>

      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-xs transition-opacity"
            onClick={onClose}
          />
          <div className="relative w-64 max-w-xs h-full bg-[#FFFFFF] border-r border-[#E2E8F0] shadow-2xl z-10 flex flex-col">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};

export default RenterSidebar;
