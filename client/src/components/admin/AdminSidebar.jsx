import React from 'react';
import { Link } from 'react-router-dom';
import Logo from '../common/Logo';
import {
  Home,
  Layers,
  ShieldCheck,
  Users,
  AlertTriangle,
  CreditCard,
  BarChart3,
  Clock,
  User,
  Settings,
  HelpCircle,
  X,
} from 'lucide-react';

export const AdminSidebar = ({ isOpen, onClose, activeTab, onTabChange }) => {
  const primaryNav = [
    { key: 'overview', label: 'Dashboard', icon: Home },
    { key: 'listings', label: 'Listings Moderation', icon: Layers },
    { key: 'documents', label: 'Provider Verification', icon: ShieldCheck },
    { key: 'users', label: 'User Management', icon: Users },
    { key: 'complaints', label: 'Complaints & Disputes', icon: AlertTriangle },
    { key: 'payments', label: 'Payments & Refunds', icon: CreditCard },
    { key: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
    { key: 'audit', label: 'Audit Logs', icon: Clock },
  ];

  const secondaryNav = [
    { label: 'Profile', path: '/profile', icon: User },
    { label: 'Settings', path: '/settings', icon: Settings },
    { label: 'Help & Support', path: '/help', icon: HelpCircle },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white text-neutral-900 p-4 select-none">
      {/* ADMIN Role Tag & Mobile Close */}
      <div className="mb-3 px-1 flex items-center justify-between">
        <span className="font-mono text-[10px] font-semibold tracking-[0.18em] text-neutral-400 uppercase">
          ADMIN // CONTROL
        </span>
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-neutral-900" />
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
      <nav className="space-y-1" aria-label="Admin Navigation">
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
      <div className="mt-auto pt-6 text-[11px] text-neutral-400 leading-relaxed px-3">
        DriveNPark Administration
        <div className="w-4 h-0.5 bg-neutral-300 mt-2" />
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-56 xl:w-60 sticky top-16 sm:top-[72px] h-[calc(100vh-4rem)] sm:h-[calc(100vh-4.5rem)] border-r border-neutral-200 shrink-0 z-30 overflow-y-auto bg-white">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 lg:hidden animate-in fade-in duration-200"
          onClick={onClose}
        />
      )}

      {/* Mobile Offcanvas Drawer */}
      <div
        className={`fixed top-0 bottom-0 left-0 w-72 bg-white z-50 lg:hidden shadow-2xl transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </div>
    </>
  );
};

export default AdminSidebar;

