import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Logo from '../components/common/Logo';
import { HeroCurves } from '../components/common/DecorativeCurves';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

export const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { success, error: toastError } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const redirectTarget = location.state?.from?.pathname || null;

  const handleLoginSubmit = async (e) => {
    e?.preventDefault();
    if (!email || !password) {
      setErrorMessage('Please enter both email and password.');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      const user = await login(email, password);
      success(`Welcome back, ${user.name}!`);

      if (redirectTarget) {
        navigate(redirectTarget);
      } else if (user.role === 'ADMIN') {
        navigate('/admin/dashboard');
      } else if (user.role === 'PROVIDER') {
        navigate('/provider/dashboard');
      } else {
        navigate('/finder/dashboard');
      }
    } catch (err) {
      const msg = err.message || 'Invalid email or password.';
      setErrorMessage(msg);
      toastError(msg);
    } finally {
      setLoading(false);
    }
  };

  const benefits = [
    'Book and manage parking easily',
    'Access your reservations anytime',
    'Secure and quick payments',
  ];

  return (
    <div className="min-h-[calc(100vh-4.5rem)] grid grid-cols-1 lg:grid-cols-12 bg-white text-neutral-900">
      {/* Left 50%: Pure Black OXI-Inspired Editorial Panel */}
      <section className="lg:col-span-6 bg-[#000000] text-white px-6 sm:px-12 lg:px-16 py-12 sm:py-16 lg:py-20 flex flex-col justify-between relative overflow-hidden border-b lg:border-b-0 lg:border-r border-white/10">
        <div className="space-y-8 relative z-10 max-w-lg">
          <div className="flex items-center gap-3">
            <span className="w-6 h-px bg-white/40" />
            <span className="eyebrow text-neutral-400">01 // DRIVENPARK ACCESS</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.035em] leading-[1.02] text-white">
            Welcome back<br />to DriveNPark.
          </h1>

          <p className="text-sm sm:text-base text-neutral-400 leading-relaxed max-w-md">
            One unified platform engineered for drivers, property owners, and platform administrators.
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
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-1.5 border-b border-neutral-200 pb-5">
            <span className="eyebrow text-neutral-400 block">AUTHENTICATION</span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900">
              Sign in to your account
            </h2>
            <p className="text-xs text-neutral-500">
              Enter your credentials to access your role dashboard.
            </p>
          </div>

              {errorMessage && (
                <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                {/* Email Field */}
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

                {/* Password Field */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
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

                {/* Remember Me & Forgot Password */}
                <div className="flex items-center justify-between text-xs pt-1">
                  <label className="flex items-center gap-2 cursor-pointer text-neutral-600">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-neutral-300 text-black focus:ring-black"
                    />
                    <span>Remember me</span>
                  </label>

                  <Link
                    to="/forgot-password"
                    className="font-semibold text-neutral-700 hover:text-black transition-colors"
                  >
                    Forgot Password?
                  </Link>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-full bg-black text-white hover:bg-neutral-800 disabled:bg-neutral-400 font-semibold text-sm transition-all shadow-sm"
                >
                  {loading ? 'Logging in...' : 'Login'}
                </button>
              </form>

              {/* Divider */}
              <div className="relative flex items-center justify-center pt-2">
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
                onClick={() => success('Google authentication ready.')}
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

              {/* Bottom Register Link */}
              <p className="text-center text-xs text-neutral-500 pt-2">
                Don't have an account?{' '}
                <Link
                  to="/register"
                  className="font-bold text-neutral-900 hover:underline"
                >
                  Sign up
                </Link>
              </p>
        </div>
      </section>
    </div>
  );
};

export default LoginPage;
