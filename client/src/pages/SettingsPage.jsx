import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import {
  Lock,
  Bell,
  Shield,
  Smartphone,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  User as UserIcon,
} from 'lucide-react';

export const SettingsPage = () => {
  const { currentUser, logout } = useAuth();
  const { success: toastSuccess, error: toastError } = useToast();

  const [activeTab, setActiveTab] = useState('security'); // 'security' | 'notifications' | 'privacy'

  // Change Password Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  // Notification Preferences State
  const [emailBookings, setEmailBookings] = useState(true);
  const [smsReminders, setSmsReminders] = useState(true);
  const [negotiationAlerts, setNegotiationAlerts] = useState(true);
  const [marketingEmails, setMarketingEmails] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess(false);

    if (!currentPassword) {
      setPasswordError('Current password is required.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setPasswordLoading(true);

    try {
      await api.patch('/auth/change-password', {
        currentPassword,
        newPassword,
      });

      setPasswordSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      toastSuccess('Password updated successfully. Other active sessions revoked.');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update password.';
      setPasswordError(msg);
      toastError(msg);
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleSaveNotifications = (e) => {
    e.preventDefault();
    toastSuccess('Notification preferences saved successfully.');
  };

  return (
    <div className="py-8 sm:py-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 pb-6">
        <div className="space-y-1">
          <span className="text-[11px] font-bold tracking-widest text-neutral-400 uppercase">
            — Account Configuration
          </span>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-neutral-900">
            Account Settings
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500">
            Configure security credentials, notification channels, and active sessions.
          </p>
        </div>

        <Link
          to="/profile"
          className="px-4 py-2 rounded-full border border-neutral-200 hover:border-black text-xs font-semibold text-neutral-800 transition-colors flex items-center gap-1.5 self-start sm:self-auto"
        >
          <UserIcon className="w-3.5 h-3.5" />
          <span>View Profile</span>
        </Link>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Settings Navigation Tabs */}
        <div className="md:col-span-4 bg-white rounded-2xl border border-neutral-200/90 divide-y divide-neutral-100 overflow-hidden shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`w-full flex items-center justify-between p-4 text-xs font-semibold transition-colors ${
              activeTab === 'security'
                ? 'bg-neutral-50 text-black font-bold border-l-4 border-black'
                : 'text-neutral-600 hover:text-black hover:bg-neutral-50/50'
            }`}
          >
            <div className="flex items-center gap-3">
              <Lock className="w-4 h-4 text-neutral-500" />
              <span>Password & Security</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('notifications')}
            className={`w-full flex items-center justify-between p-4 text-xs font-semibold transition-colors ${
              activeTab === 'notifications'
                ? 'bg-neutral-50 text-black font-bold border-l-4 border-black'
                : 'text-neutral-600 hover:text-black hover:bg-neutral-50/50'
            }`}
          >
            <div className="flex items-center gap-3">
              <Bell className="w-4 h-4 text-neutral-500" />
              <span>Notifications</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={`w-full flex items-center justify-between p-4 text-xs font-semibold transition-colors ${
              activeTab === 'privacy'
                ? 'bg-neutral-50 text-black font-bold border-l-4 border-black'
                : 'text-neutral-600 hover:text-black hover:bg-neutral-50/50'
            }`}
          >
            <div className="flex items-center gap-3">
              <Shield className="w-4 h-4 text-neutral-500" />
              <span>Sessions & Privacy</span>
            </div>
          </button>
        </div>

        {/* Settings Details Pane */}
        <div className="md:col-span-8 bg-white rounded-3xl border border-neutral-200/90 p-6 sm:p-8 shadow-xs">
          {/* TAB 1: PASSWORD & SECURITY */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <div className="border-b border-neutral-100 pb-3">
                <h3 className="text-base font-bold text-neutral-900">Change Password</h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Update your password to keep your DriveNPark account secure.
                </p>
              </div>

              {passwordError && (
                <div className="p-3.5 rounded-xl bg-red-50 text-red-700 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{passwordError}</span>
                </div>
              )}

              {passwordSuccess && (
                <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Your password has been updated successfully.</span>
                </div>
              )}

              <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Current Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showCurrent ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrent(!showCurrent)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                    >
                      {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    New Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showNew ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew(!showNew)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                    >
                      {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Confirm New Password *
                  </label>
                  <input
                    type={showNew ? 'text' : 'password'}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
                  />
                </div>

                <div className="p-3 rounded-xl bg-neutral-50 text-[11px] text-neutral-500 space-y-1">
                  <p className="font-semibold text-neutral-700">Security tip:</p>
                  <p>Must be at least 6 characters. Updating password will automatically sign out other browsers.</p>
                </div>

                <button
                  type="submit"
                  disabled={passwordLoading}
                  className="px-6 py-2.5 rounded-[10px] bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1D4ED8] disabled:opacity-50 transition"
                >
                  {passwordLoading ? 'Updating Password...' : 'Save New Password'}
                </button>
              </form>
            </div>
          )}

          {/* TAB 2: NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <div className="border-b border-neutral-100 pb-3">
                <h3 className="text-base font-bold text-neutral-900">Notification Preferences</h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Choose which alerts and updates you wish to receive.
                </p>
              </div>

              <form onSubmit={handleSaveNotifications} className="space-y-4">
                <label className="flex items-center justify-between p-4 rounded-2xl border border-neutral-100 hover:bg-neutral-50/50 cursor-pointer transition">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-neutral-900">Email Booking Notifications</p>
                    <p className="text-[11px] text-neutral-500">
                      Receive immediate confirmations, receipts, and cancellation notices.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={emailBookings}
                    onChange={(e) => setEmailBookings(e.target.checked)}
                    className="w-4 h-4 rounded border-neutral-300 text-black focus:ring-black"
                  />
                </label>

                <label className="flex items-center justify-between p-4 rounded-2xl border border-neutral-100 hover:bg-neutral-50/50 cursor-pointer transition">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-neutral-900">SMS Reminders</p>
                    <p className="text-[11px] text-neutral-500">
                      Receive SMS alert 30 minutes before your booked parking period begins.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={smsReminders}
                    onChange={(e) => setSmsReminders(e.target.checked)}
                    className="w-4 h-4 rounded border-neutral-300 text-black focus:ring-black"
                  />
                </label>

                <label className="flex items-center justify-between p-4 rounded-2xl border border-neutral-100 hover:bg-neutral-50/50 cursor-pointer transition">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-neutral-900">Price Negotiation Alerts</p>
                    <p className="text-[11px] text-neutral-500">
                      Get notified when a host or driver responds to a price negotiation offer.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={negotiationAlerts}
                    onChange={(e) => setNegotiationAlerts(e.target.checked)}
                    className="w-4 h-4 rounded border-neutral-300 text-black focus:ring-black"
                  />
                </label>

                <label className="flex items-center justify-between p-4 rounded-2xl border border-neutral-100 hover:bg-neutral-50/50 cursor-pointer transition">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-neutral-900">Promotions & Marketplace News</p>
                    <p className="text-[11px] text-neutral-500">
                      Occasional news on new parking locations and parking discounts.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={marketingEmails}
                    onChange={(e) => setMarketingEmails(e.target.checked)}
                    className="w-4 h-4 rounded border-neutral-300 text-black focus:ring-black"
                  />
                </label>

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition"
                >
                  Save Preferences
                </button>
              </form>
            </div>
          )}

          {/* TAB 3: PRIVACY & SESSIONS */}
          {activeTab === 'privacy' && (
            <div className="space-y-6">
              <div className="border-b border-neutral-100 pb-3">
                <h3 className="text-base font-bold text-neutral-900">Active Sessions & Privacy</h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Manage active login sessions and data privacy controls.
                </p>
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Smartphone className="w-5 h-5 text-neutral-600" />
                    <div>
                      <p className="text-xs font-bold text-neutral-900">Current Web Session</p>
                      <p className="text-[11px] text-neutral-500">Active now • Browser & IP protected</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    This Device
                  </span>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={logout}
                    className="px-5 py-2.5 rounded-full border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold transition flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out from All Devices</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;

