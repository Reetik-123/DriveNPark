import React from 'react';
import { Link } from 'react-router-dom';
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
    <div
      className="flex flex-col h-full bg-[#FFFFFF] text-[#0F172A] p-5 select-none"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      {/* Top: DriveNPark Logo + Admin Indigo Tag */}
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
            <span className="text-[10px] font-semibold tracking-[0.14em] text-[#64748B] uppercase">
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

      {/* Group 1: PLATFORM OPS */}
      <div className="mt-6 mb-2 px-2">
        <span className="text-[10px] font-bold tracking-[0.14em] text-[#94A3B8] uppercase">
          PLATFORM OPS
        </span>
      </div>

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
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-[13px] transition-all ${
                isActive
                  ? 'bg-[#EEF2FF] text-[#4F46E5] font-semibold'
                  : 'text-[#475569] font-medium hover:text-[#0F172A] hover:bg-[#F8FAFC]'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-[#4F46E5] stroke-[2.2]' : 'text-[#64748B] stroke-[1.9]'
                }`}
              />
              <span>{item.label}</span>
            </button>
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
            <Link
              key={item.label}
              to={item.path}
              onClick={onClose}
              className="flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-[13px] font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-all"
            >
              <Icon className="w-4 h-4 text-[#64748B] stroke-[1.9] shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Footer Card */}
      <div className="mt-auto pt-5">
        <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
          <p className="text-xs font-medium text-[#475569] leading-relaxed">
            DriveNPark Governance & Moderation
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

export default AdminSidebar;
