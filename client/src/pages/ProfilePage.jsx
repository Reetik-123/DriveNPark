import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import {
  User as UserIcon,
  Mail,
  Phone,
  Shield,
  Calendar,
  Settings,
  Edit3,
  CheckCircle2,
  AlertCircle,
  Building2,
  FileText,
  Star,
  LogOut,
} from 'lucide-react';

export const ProfilePage = () => {
  const navigate = useNavigate();
  const { currentUser, role, fetchCurrentUser, logout } = useAuth();
  const { success: toastSuccess, error: toastError } = useToast();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [saving, setSaving] = useState(false);

  // Provider specific details
  const [providerProfile, setProviderProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  useEffect(() => {
    setName(currentUser?.name || '');
    setPhone(currentUser?.phone || '');
    setBio(currentUser?.bio || '');

    if (role === 'PROVIDER') {
      setLoadingProfile(true);
      api.get('/provider/profile')
        .then((res) => setProviderProfile(res.data?.profile || null))
        .catch(() => setProviderProfile(null))
        .finally(() => setLoadingProfile(false));
    }
  }, [currentUser, role]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toastError('Name cannot be empty.');
      return;
    }

    setSaving(true);
    try {
      await api.patch('/auth/profile', {
        name: name.trim(),
        phone: phone.trim(),
        bio: bio.trim(),
      });
      await fetchCurrentUser();
      setIsEditing(false);
      toastSuccess('Profile updated successfully.');
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const userInitial = currentUser?.name
    ? currentUser.name.trim().charAt(0).toUpperCase()
    : 'U';

  const roleLabel =
    role === 'PROVIDER' ? 'Parking Host / Owner' : role === 'ADMIN' ? 'Platform Administrator' : 'Renter / Driver';

  const memberSince = currentUser?.createdAt
    ? new Date(currentUser.createdAt).toLocaleDateString([], {
        month: 'long',
        year: 'numeric',
      })
    : 'Recently';

  return (
    <div className="py-8 sm:py-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 pb-6">
        <div className="space-y-1">
          <span className="text-[11px] font-bold tracking-widest text-neutral-400 uppercase">
            — User Identity
          </span>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-neutral-900">
            My Profile
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500">
            View and manage your personal details and host identity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/settings"
            className="px-4 py-2 rounded-[10px] border border-[#E2E8F0] hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] transition-colors flex items-center gap-1.5"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Account Settings</span>
          </Link>
          <button
            type="button"
            onClick={() => setIsEditing(!isEditing)}
            className="px-4 py-2 rounded-[10px] bg-[#2563EB] text-white hover:bg-[#1D4ED8] text-xs font-semibold transition-colors flex items-center gap-1.5"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{isEditing ? 'Cancel Edit' : 'Edit Profile'}</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
            className="px-4 py-2 rounded-full border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold transition-colors flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Main Profile Identity Card */}
      <div className="bg-white rounded-3xl border border-neutral-200/90 p-6 sm:p-8 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-neutral-900 text-white font-extrabold text-3xl sm:text-4xl flex items-center justify-center shrink-0 shadow-sm">
            {userInitial}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-2xl font-black text-neutral-900">
                {currentUser?.name || 'User'}
              </h2>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-neutral-100 text-neutral-900 border border-neutral-200">
                {roleLabel}
              </span>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                Active Account
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-500">{currentUser?.email}</p>
            <p className="text-[11px] text-neutral-400 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>Member since {memberSince}</span>
            </p>
          </div>
        </div>

        {/* Edit Form or Read-only Grid */}
        {isEditing ? (
          <form onSubmit={handleSaveProfile} className="space-y-4 pt-4 border-t border-neutral-100">
            <h3 className="text-sm font-bold text-neutral-900">Edit Personal Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs sm:text-sm text-neutral-900 focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs sm:text-sm text-neutral-900 focus:outline-none focus:border-black"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Bio / About
              </label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                placeholder="A brief note about yourself or your parking spaces..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs sm:text-sm text-neutral-900 focus:outline-none focus:border-black"
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-full bg-black text-white text-xs font-semibold hover:bg-neutral-800 disabled:opacity-50 transition"
              >
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-5 py-2.5 rounded-full border border-neutral-200 text-neutral-700 text-xs font-semibold hover:bg-neutral-50 transition"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-neutral-100 text-xs">
            <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-100 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                Full Name
              </span>
              <p className="font-bold text-neutral-900">{currentUser?.name || 'Not set'}</p>
            </div>

            <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-100 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                Email Address
              </span>
              <p className="font-bold text-neutral-900">{currentUser?.email}</p>
            </div>

            <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-100 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                Phone Number
              </span>
              <p className="font-bold text-neutral-900">{currentUser?.phone || 'Not provided'}</p>
            </div>
          </div>
        )}

        {currentUser?.bio && !isEditing && (
          <div className="pt-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
              Bio
            </span>
            <p className="text-xs text-neutral-600 bg-neutral-50 p-4 rounded-2xl border border-neutral-100">
              {currentUser.bio}
            </p>
          </div>
        )}
      </div>

      {/* Provider Host Profile Section (If role === PROVIDER) */}
      {role === 'PROVIDER' && (
        <div className="bg-white rounded-3xl border border-neutral-200/90 p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-neutral-900" />
              <h3 className="text-base font-bold text-neutral-900">
                Host / Provider Details
              </h3>
            </div>
            <Link
              to="/provider/dashboard"
              className="text-xs font-semibold text-neutral-700 hover:text-black underline"
            >
              Open Host Console →
            </Link>
          </div>

          {providerProfile ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-100 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                  Business / Host Name
                </span>
                <p className="font-bold text-neutral-900">{providerProfile.businessName || 'Personal Host'}</p>
              </div>

              <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-100 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                  Verification Status
                </span>
                <p className="font-bold text-emerald-700">{providerProfile.verificationStatus}</p>
              </div>

              <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-100 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                  Host Contact
                </span>
                <p className="font-bold text-neutral-900">{providerProfile.phoneNumber || 'Default phone'}</p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-neutral-500">
              Provider profile is configured in the Owner Dashboard.
            </p>
          )}
        </div>
      )}

      {/* Quick Navigation to Settings Card */}
      <div className="p-6 rounded-3xl bg-neutral-50 border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-bold text-neutral-900">Need to change your password or notifications?</h4>
          <p className="text-xs text-neutral-500 mt-0.5">
            Manage your account security, change password, and notification preferences in Settings.
          </p>
        </div>
        <Link
          to="/settings"
          className="px-5 py-2.5 rounded-full bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition whitespace-nowrap self-start sm:self-auto"
        >
          Go to Settings →
        </Link>
      </div>
    </div>
  );
};

export default ProfilePage;
