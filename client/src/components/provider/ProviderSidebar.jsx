import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import Logo from '../common/Logo';
import {
  Home,
  Layers,
  PlusCircle,
  Calendar,
  Coins,
  User,
  Settings,
  HelpCircle,
  ShieldCheck,
  X,
} from 'lucide-react';

export const ProviderSidebar = ({ isOpen, onClose, activeTab, onTabChange }) => {
  const primaryNav = [
    { key: 'dashboard', label: 'Dashboard', icon: Home },
    { key: 'listings', label: 'My Listings', icon: Layers },
    { key: 'add', label: 'Add Space', icon: PlusCircle },
    { key: 'bookings', label: 'Bookings', icon: Calendar },
    { key: 'earnings', label: 'Earnings', icon: Coins },
    { key: 'verification', label: 'Verification & Docs', icon: ShieldCheck },
  ];

  const secondaryNav = [
    { label: 'Profile', path: '/profile', icon: User },
    { label: 'Settings', path: '/settings', icon: Settings },
    { label: 'Help & Support', path: '/how-it-works', icon: HelpCircle },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white text-neutral-900 p-4 select-none">
      {/* PROVIDER Role Section & Mobile Close */}
      <div className="mb-3 px-1 flex items-center justify-between">
        <span className="font-mono text-[10px] font-semibold tracking-[0.18em] text-neutral-400 uppercase">
          PROVIDER // HOST
        </span>
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-black" />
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
      <nav className="space-y-1" aria-label="Provider Navigation">
        {primaryNav.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                if (onTabChange) onTabChange(item.key);
                if (onClose) onClose();
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all ${
                isActive
                  ? 'bg-black text-white font-semibold shadow-sm'
                  : 'text-neutral-600 hover:text-black hover:bg-neutral-100'
              }`}
            >
              <Icon className="w-4 h-4 stroke-[2]" />
              <span>{item.label}</span>
            </button>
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
            <Link
              key={item.label}
              to={item.path}
              onClick={onClose}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm text-neutral-600 hover:text-black hover:bg-neutral-100 transition-all"
            >
              <Icon className="w-4 h-4 stroke-[2]" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Tagline */}
      <div className="mt-auto pt-6 border-t border-neutral-100">
        <p className="text-xs font-medium text-neutral-900 leading-snug">
          Monetize your space<br />on your terms.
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

export default ProviderSidebar;

