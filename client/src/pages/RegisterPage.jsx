import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Logo from '../components/common/Logo';
import { HeroCurves } from '../components/common/DecorativeCurves';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  AlertCircle,
} from 'lucide-react';

export const RegisterPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { register } = useAuth();
  const { success, error: toastError } = useToast();

  const initialRoleParam = searchParams.get('role');
  const [role, setRole] = useState(
    initialRoleParam === 'PROVIDER' || initialRoleParam === 'OWNER' ? 'PROVIDER' : 'FINDER'
  );

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      setErrorMessage('Please provide your full name.');
      return;
    }
    if (!email.trim()) {
      setErrorMessage('Please provide your email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      const user = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });

      success(`Welcome to DriveNPark, ${user.name}!`);
      if (user.role === 'PROVIDER') {
        navigate('/provider/dashboard');
      } else {
        navigate('/finder/dashboard');
      }
    } catch (err) {
      const msg = err.message || 'Registration failed.';
      setErrorMessage(msg);
      toastError(msg);
    } finally {
      setLoading(false);
    }
  };

  const benefits = [
    'Book parking spaces instantly',
    'List your own parking space',
    'Manage bookings and payments',
  ];

  return (
    <div className="min-h-[calc(100vh-4.5rem)] grid grid-cols-1 lg:grid-cols-12 bg-white text-neutral-900">
      {/* Left 50%: Pure Black OXI-Inspired Editorial Panel */}
      <section className="lg:col-span-6 bg-[#000000] text-white px-6 sm:px-12 lg:px-16 py-12 sm:py-16 lg:py-20 flex flex-col justify-between relative overflow-hidden border-b lg:border-b-0 lg:border-r border-white/10">
        <div className="space-y-8 relative z-10 max-w-lg">
          <div className="flex items-center gap-3">
            <span className="w-6 h-px bg-white/40" />
            <span className="eyebrow text-neutral-400">01 // CREATE ACCOUNT</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.035em] leading-[1.02] text-white">
            Join the smart<br />parking network.
          </h1>

          <p className="text-sm sm:text-base text-neutral-400 leading-relaxed max-w-md">
            Create an account to reserve verified parking spots in seconds or monetize your unused driveway.
          </p>
        </div>

        {/* Numbered Architectural Spec Rows */}
        <div className="mt-12 pt-8 border-t border-white/15 divide-y divide-white/10 relative z-10 max-w-lg">
          {benefits.map((b, idx) => (
            <div key={b} className="py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <span className="font-mono text-[11px] text-neutral-500 tabular-nums">
                  0{idx + 1}
                </span>
                <span className="text-xs sm:text-sm font-medium text-neutral-200">
                  {b}
                </span>
              </div>
              <CheckCircle2 className="w-4 h-4 text-white/70 shrink-0" />
            </div>
          ))}
        </div>
      </section>

      {/* Right 50%: Crisp White Architectural Form Panel */}
      <section className="lg:col-span-6 bg-white px-6 sm:px-12 lg:px-16 py-12 sm:py-16 flex items-center justify-center relative">
        <div className="w-full max-w-md space-y-5">
          <div className="space-y-1.5 border-b border-neutral-200 pb-4">
            <span className="eyebrow text-neutral-400 block">ONBOARDING</span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900">
              Create Account
            </h2>
            <p className="text-xs text-neutral-500">
              Choose your account type and start in seconds.
            </p>
          </div>

              {/* Role Toggle: Renter / Owner */}
              <div className="flex rounded-xl bg-neutral-100 p-1">
                <button
                  type="button"
                  onClick={() => setRole('FINDER')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    role === 'FINDER'
                      ? 'bg-white text-black shadow-xs font-bold'
                      : 'text-neutral-500 hover:text-black'
                  }`}
                >
                  Renter
                </button>
                <button
                  type="button"
                  onClick={() => setRole('PROVIDER')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    role === 'PROVIDER'
                      ? 'bg-white text-black shadow-xs font-bold'
                      : 'text-neutral-500 hover:text-black'
                  }`}
                >
                  Owner
                </button>
              </div>

              {errorMessage && (
                <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Lakshay Sharma"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs sm:text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-black transition-colors"
                  />
                </div>

                {/* Email Address */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs sm:text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-black transition-colors"
                  />
                </div>

                {/* Password */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      required
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-neutral-200 text-xs sm:text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-black transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Confirm Password
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs sm:text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-black transition-colors"
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-full bg-black text-white hover:bg-neutral-800 disabled:bg-neutral-400 font-semibold text-sm transition-all shadow-sm mt-2"
                >
                  {loading ? 'Creating Account...' : 'Create Account'}
                </button>
              </form>

              {/* Divider */}
              <div className="relative flex items-center justify-center pt-1">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-neutral-200" />
                </div>
                <span className="relative bg-white px-3 text-[11px] text-neutral-400 font-medium">
                  Or continue with
                </span>
              </div>

              {/* Google Button */}
              <button
                type="button"
                onClick={() => success('Google registration demo mode.')}
                className="w-full py-2.5 rounded-full border border-neutral-200 hover:border-neutral-400 bg-white text-neutral-700 font-semibold text-xs sm:text-sm transition-all flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              {/* Bottom Login Link */}
              <p className="text-center text-xs text-neutral-500 pt-1">
                Already have an account?{' '}
                <Link
                  to="/login"
                  className="font-bold text-neutral-900 hover:underline"
                >
                  Sign in
                </Link>
              </p>
        </div>
      </section>
    </div>
  );
};

export default RegisterPage;
