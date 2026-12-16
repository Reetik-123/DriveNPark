import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import Logo from '../components/common/Logo';
import { ShieldAlert, Send, LogOut, Clock, CheckCircle2 } from 'lucide-react';
import { HeroCurves } from '../components/common/DecorativeCurves';

export const SuspendedPage = () => {
  const { currentUser, logout } = useAuth();
  const { success, error: toastError } = useToast();

  const [reason, setReason] = useState('');
  const [appeals, setAppeals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchingAppeals, setFetchingAppeals] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const loadMyAppeals = async () => {
    setFetchingAppeals(true);
    try {
      const res = await api.get('/appeals/my');
      setAppeals(res.data.appeals || []);
    } catch (err) {
      console.warn('Unable to load appeals:', err);
    } finally {
      setFetchingAppeals(false);
    }
  };

  useEffect(() => {
    loadMyAppeals();
  }, []);

  const handleSubmitAppeal = async (e) => {
    e.preventDefault();
    if (reason.trim().length < 10) {
      setErrorMessage('Please provide a detailed explanation of at least 10 characters.');
      return;
    }

    setLoading(true);
    setErrorMessage('');
    setStatusMessage('');

    try {
      await api.post('/appeals', {
        reason: reason.trim(),
      });
      success('Appeal submitted successfully to platform administrators.');
      setStatusMessage('Your appeal has been lodged and is pending administrative review.');
      setReason('');
      await loadMyAppeals();
    } catch (err) {
      const msg = err.response?.data?.message || err.customMessage || 'Failed to submit appeal.';
      setErrorMessage(msg);
      toastError(msg);
    } finally {
      setLoading(false);
    }
  };

  const hasPendingAppeal = appeals.some((a) => a.status === 'PENDING');

  return (
    <div className="min-h-screen bg-white text-neutral-900 selection:bg-neutral-900 selection:text-white flex items-center justify-center p-6 relative overflow-hidden">
      <HeroCurves />

      <div className="relative z-10 w-full max-w-xl space-y-6">
        {/* Header */}
        <div className="text-center space-y-3">
          <Logo variant="full" size="md" className="mx-auto" />
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-neutral-100 text-neutral-800 border border-neutral-200">
            <ShieldAlert className="w-4 h-4 text-neutral-900" />
            <span>Account Suspended</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
            Account Access Restricted
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 max-w-md mx-auto">
            Your account ({currentUser?.email}) has been deactivated by platform administrators due to policy, conduct, or safety review.
          </p>
        </div>

        {/* Appeal Submission Card */}
        <div className="bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8 space-y-6 shadow-sm">
          {statusMessage && (
            <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
              ⚠️ {errorMessage}
            </div>
          )}

          {hasPendingAppeal ? (
            <div className="p-5 rounded-2xl bg-neutral-50 border border-neutral-200 text-center space-y-2">
              <Clock className="w-6 h-6 text-neutral-600 mx-auto" />
              <h3 className="text-sm font-bold text-neutral-900">Appeal Under Administrative Review</h3>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                You have an active appeal pending review. The administration team will inspect your submission and update your account.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmitAppeal} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-neutral-700">
                  Lodge an Appeal
                </label>
                <p className="text-[11px] text-neutral-400">
                  Provide context or clarifying details to request reinstatement.
                </p>
              </div>

              <textarea
                required
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Explain the situation or any misunderstandings..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
              />

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-black text-white text-xs font-semibold hover:bg-neutral-800 disabled:opacity-50 transition"
              >
                {loading ? 'Submitting Appeal...' : 'Submit Appeal to Admin'}
              </button>
            </form>
          )}

          {/* Past Appeals List */}
          {appeals.length > 0 && (
            <div className="pt-4 border-t border-neutral-100 space-y-3">
              <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider">
                Appeal History ({appeals.length})
              </h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {appeals.map((a) => (
                  <div
                    key={a._id}
                    className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-neutral-900">{a.status}</span>
                      <span className="text-[10px] text-neutral-400">
                        {new Date(a.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-600 truncate">{a.reason}</p>
                    {a.adminNotes && (
                      <p className="text-[11px] text-neutral-800 font-medium">
                        Admin Note: {a.adminNotes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-neutral-100 flex items-center justify-between">
            <button
              type="button"
              onClick={logout}
              className="text-xs font-semibold text-neutral-600 hover:text-black flex items-center gap-1 transition"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuspendedPage;
