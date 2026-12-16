import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import Logo from '../components/common/Logo';
import { HeroCurves } from '../components/common/DecorativeCurves';
import { Mail, CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [demoResetToken, setDemoResetToken] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      setErrorMessage('Please enter your email address.');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      const res = await api.post('/auth/forgot-password', { email });
      setSubmitted(true);
      if (res.data?.resetToken) {
        setDemoResetToken(res.data.resetToken);
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Failed to send reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900 relative overflow-hidden flex flex-col justify-between">
      <HeroCurves />

      {/* Header */}
      <header className="relative z-10 px-6 sm:px-12 py-6 flex items-center justify-between">
        <Logo variant="full" size="md" isDark={false} />
        <Link
          to="/login"
          className="text-xs sm:text-sm font-semibold text-neutral-600 hover:text-black transition-colors flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Login</span>
        </Link>
      </header>

      {/* Main Container */}
      <main className="relative z-10 max-w-md w-full mx-auto px-4 sm:px-6 py-12 flex-1 flex items-center">
        <div className="w-full bg-white rounded-3xl border border-neutral-200/90 p-6 sm:p-8 shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900">
              Reset your password
            </h1>
            <p className="text-xs text-neutral-500">
              Enter your email address and we'll send you a link to reset your password.
            </p>
          </div>

          {errorMessage && (
            <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {submitted ? (
            <div className="p-6 rounded-2xl bg-neutral-50 border border-neutral-200 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-black text-white flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-neutral-900">Reset instructions sent</h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                If an account exists for <strong className="text-neutral-800">{email}</strong>, you will receive password reset instructions.
              </p>

              {demoResetToken && (
                <div className="mt-4 p-3 rounded-xl bg-neutral-100 text-left space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
                    Direct Reset Link:
                  </span>
                  <Link
                    to={`/reset-password?token=${demoResetToken}`}
                    className="block text-xs font-bold text-black underline truncate"
                  >
                    Click here to set a new password →
                  </Link>
                </div>
              )}

              <div className="pt-3">
                <Link
                  to="/login"
                  className="inline-block px-5 py-2 rounded-full bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition"
                >
                  Return to Login
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs sm:text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-black transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1 text-[11px] text-neutral-500">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-neutral-400" />
                  <span>Secure and encrypted link</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-neutral-400" />
                  <span>Valid for 1 hour</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-full bg-black text-white hover:bg-neutral-800 disabled:bg-neutral-400 font-semibold text-xs sm:text-sm transition-all shadow-sm"
              >
                {loading ? 'Sending link...' : 'Send Reset Link'}
              </button>
            </form>
          )}

          <p className="text-center text-xs text-neutral-500">
            Remember your password?{' '}
            <Link to="/login" className="font-bold text-neutral-900 hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </main>

      <footer className="relative z-10 py-6 text-center text-xs text-neutral-400">
        © {new Date().getFullYear()} DriveNPark Technologies. All rights reserved.
      </footer>
    </div>
  );
};

export default ForgotPasswordPage;

