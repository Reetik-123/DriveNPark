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

      const isRoleMismatchRedirect =
        (user.role === 'ADMIN' &&
          (redirectTarget?.startsWith('/finder') || redirectTarget?.startsWith('/provider'))) ||
        (user.role === 'PROVIDER' &&
          (redirectTarget?.startsWith('/finder') || redirectTarget?.startsWith('/admin'))) ||
        (user.role === 'FINDER' &&
          (redirectTarget?.startsWith('/provider') || redirectTarget?.startsWith('/admin')));

      if (redirectTarget && !isRoleMismatchRedirect) {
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
    <div className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] text-[#0F172A] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-[440px] bg-white rounded-[20px] border border-[#E2E8F0] shadow-card p-7 sm:p-8 space-y-6">
        {/* Header with Cobalt Logo Mark */}
        <div className="text-center space-y-3">
          <div className="w-11 h-11 rounded-[12px] bg-[#2563EB] text-white flex items-center justify-center font-extrabold text-xl mx-auto shadow-xs">
            P
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-extrabold text-[#0F172A] tracking-[-0.02em]">
              Welcome back
            </h1>
            <p className="text-xs sm:text-sm text-[#475569]">
              Sign in to your DriveNPark account
            </p>
          </div>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#EF4444]" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleLoginSubmit} className="space-y-4">
          {/* Email Field */}
          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
              className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all"
            />
          </div>

          {/* Password Field */}
          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full px-3.5 py-2.5 pr-10 rounded-[10px] border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#475569]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Remember Me & Forgot Password */}
          <div className="flex items-center justify-between text-xs pt-0.5">
            <label className="flex items-center gap-2 cursor-pointer text-[#475569]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB]"
              />
              <span>Remember me</span>
            </label>

            <Link
              to="/forgot-password"
              className="font-semibold text-[#2563EB] hover:text-[#1D4ED8] transition-colors"
            >
              Forgot Password?
            </Link>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-[10px] bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white font-semibold text-sm transition-colors shadow-xs"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {/* Bottom Register Link */}
        <p className="text-center text-xs text-[#475569] pt-2 border-t border-[#F1F5F9]">
          Don't have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
          >
            Get Started
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
