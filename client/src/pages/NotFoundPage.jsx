import React from 'react';
import { Link } from 'react-router-dom';
import Logo from '../components/common/Logo';
import { Home, ArrowLeft } from 'lucide-react';
import { HeroCurves } from '../components/common/DecorativeCurves';

export const NotFoundPage = () => {
  return (
    <div className="min-h-screen bg-white text-neutral-900 selection:bg-neutral-900 selection:text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <HeroCurves />

      <div className="relative z-10 max-w-md w-full text-center space-y-6">
        <Logo variant="full" size="md" className="mx-auto" />

        <div className="space-y-2">
          <div className="text-7xl font-black text-neutral-900 tracking-tighter">404</div>
          <h1 className="text-2xl font-black text-neutral-900 tracking-tight">
            Page Not Found
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 max-w-sm mx-auto leading-relaxed">
            The parking space, route, or marketplace screen you are looking for does not exist or has been relocated.
          </p>
        </div>

        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="px-5 py-2.5 rounded-xl bg-black text-white text-xs sm:text-sm font-semibold hover:bg-neutral-800 transition shadow-sm flex items-center gap-2"
          >
            <Home className="w-4 h-4" />
            <span>Return to Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
