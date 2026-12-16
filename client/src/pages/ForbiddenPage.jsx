import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/common/Logo';
import { ShieldX, Home, ArrowLeft } from 'lucide-react';
import { HeroCurves } from '../components/common/DecorativeCurves';

export const ForbiddenPage = () => {
  const { currentUser, role } = useAuth();

  const getDashboardPath = () => {
    if (role === 'ADMIN') return '/admin/dashboard';
    if (role === 'PROVIDER') return '/provider/dashboard';
    return '/finder/dashboard';
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900 selection:bg-neutral-900 selection:text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <HeroCurves />

      <div className="relative z-10 max-w-md w-full text-center space-y-6">
        <Logo variant="full" size="md" className="mx-auto" />

        <div className="w-16 h-16 rounded-3xl bg-neutral-100 text-neutral-900 border border-neutral-200 flex items-center justify-center mx-auto shadow-sm">
          <ShieldX className="w-8 h-8 stroke-[1.5]" />
        </div>

        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
            Error 403
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
            Access Restricted
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 max-w-sm mx-auto leading-relaxed">
            You do not have administrative or operational permissions to access this specific module.
            {currentUser && (
              <span className="block mt-2 font-semibold text-neutral-900">
                Logged in as: {currentUser.role} ({currentUser.email})
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-neutral-200 text-xs sm:text-sm font-semibold text-neutral-700 hover:bg-neutral-50 transition"
          >
            Go to Home
          </Link>

          {currentUser && (
            <Link
              to={getDashboardPath()}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-black text-white text-xs sm:text-sm font-semibold hover:bg-neutral-800 transition shadow-sm"
            >
              Return to Dashboard
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForbiddenPage;
