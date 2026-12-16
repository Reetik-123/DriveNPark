import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import Logo from './common/Logo';
import { ShieldCheck, MapPin, Zap, Heart } from 'lucide-react';

export const Footer = () => {
  const location = useLocation();
  const isHome = location.pathname === '/';
  const isPublicInfoPage = ['/features', '/for-renters', '/for-owners', '/how-it-works', '/about'].includes(location.pathname);

  if (isHome) {
    return (
      <footer className="bg-[#000000] border-t border-white/10 text-neutral-400 py-12 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 border-b border-white/10 pb-8 text-center md:text-left">
            <Logo variant="full" size="md" isDark={true} />

            <div className="flex flex-wrap items-center justify-center gap-6 text-neutral-300 font-medium text-xs sm:text-sm">
              <Link to="/features" className="hover:text-white transition-colors">
                Features
              </Link>
              <Link to="/for-renters" className="hover:text-white transition-colors">
                For Renters
              </Link>
              <Link to="/for-owners" className="hover:text-white transition-colors">
                For Owners
              </Link>
              <Link to="/how-it-works" className="hover:text-white transition-colors">
                How It Works
              </Link>
              <Link to="/about" className="hover:text-white transition-colors">
                About
              </Link>
              <Link to="/listings" className="hover:text-white transition-colors">
                Marketplace
              </Link>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-neutral-500">
            <div>
              © {new Date().getFullYear()} DriveNPark Technologies. All rights reserved.
            </div>
            <div className="flex items-center gap-4">
              <span className="hover:text-neutral-400 cursor-pointer">Terms of Service</span>
              <span>•</span>
              <span className="hover:text-neutral-400 cursor-pointer">Privacy Policy</span>
              <span>•</span>
              <span className="hover:text-neutral-400 cursor-pointer">Safety Guidelines</span>
            </div>
          </div>
        </div>
      </footer>
    );
  }

  if (isPublicInfoPage) {
    return (
      <footer className="bg-white border-t border-neutral-200 text-neutral-500 py-12 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 border-b border-neutral-200 pb-8 text-center md:text-left">
            <Logo variant="full" size="md" isDark={false} />

            <div className="flex flex-wrap items-center justify-center gap-6 text-neutral-700 font-medium text-xs sm:text-sm">
              <Link to="/features" className="hover:text-black transition-colors">
                Features
              </Link>
              <Link to="/for-renters" className="hover:text-black transition-colors">
                For Renters
              </Link>
              <Link to="/for-owners" className="hover:text-black transition-colors">
                For Owners
              </Link>
              <Link to="/how-it-works" className="hover:text-black transition-colors">
                How It Works
              </Link>
              <Link to="/about" className="hover:text-black transition-colors">
                About
              </Link>
              <Link to="/listings" className="hover:text-black transition-colors">
                Marketplace
              </Link>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-neutral-500">
            <div>
              © {new Date().getFullYear()} DriveNPark Technologies. All rights reserved.
            </div>
            <div className="flex items-center gap-4">
              <span className="hover:text-black cursor-pointer">Terms of Service</span>
              <span>•</span>
              <span className="hover:text-black cursor-pointer">Privacy Policy</span>
              <span>•</span>
              <span className="hover:text-black cursor-pointer">Safety Guidelines</span>
            </div>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="bg-white border-t border-surface-border mt-auto pt-12 pb-8 text-xs text-content-secondary">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Info */}
          <div className="space-y-3 md:col-span-1">
            <Logo variant="full" size="md" />
            <p className="text-xs text-content-secondary leading-relaxed pt-1">
              DriveNPark connects drivers with guaranteed urban parking spaces, powered by Google Maps discovery, Gemini AI pricing, and verified property hosts.
            </p>
            <div className="flex items-center gap-2 pt-1 text-[11px] text-brand-600 font-semibold">
              <ShieldCheck className="w-4 h-4 text-brand-500" />
              Verified Community & Private Document Storage
            </div>
          </div>

          {/* Column 1: For Drivers */}
          <div className="space-y-2.5">
            <h4 className="font-bold text-xs uppercase tracking-wider text-content-primary">
              Drivers (Finders)
            </h4>
            <ul className="space-y-1.5">
              <li>
                <Link to="/listings" className="hover:text-brand-500 transition-colors">
                  Find & Reserve Parking
                </Link>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-brand-500 transition-colors">
                  How Booking Works
                </a>
              </li>
              <li>
                <Link to="/checkout" className="hover:text-brand-500 transition-colors">
                  Simulated Payment Checkout
                </Link>
              </li>
              <li>
                <Link to="/finder/dashboard" className="hover:text-brand-500 transition-colors">
                  Driver Dashboard
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: For Space Hosts */}
          <div className="space-y-2.5">
            <h4 className="font-bold text-xs uppercase tracking-wider text-content-primary">
              Hosts (Providers)
            </h4>
            <ul className="space-y-1.5">
              <li>
                <Link to="/register" className="hover:text-brand-500 transition-colors">
                  List Your Parking Space
                </Link>
              </li>
              <li>
                <Link to="/provider/dashboard" className="hover:text-brand-500 transition-colors">
                  Provider Studio
                </Link>
              </li>
              <li>
                <span className="text-content-muted">
                  Gemini AI Pricing Advisor
                </span>
              </li>
              <li>
                <span className="text-content-muted">
                  Private Cloudinary ID Verification
                </span>
              </li>
            </ul>
          </div>

          {/* Column 3: Platform Architecture */}
          <div className="space-y-2.5">
            <h4 className="font-bold text-xs uppercase tracking-wider text-content-primary">
              Platform Architecture
            </h4>
            <ul className="space-y-1.5 text-content-secondary">
              <li className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
                MongoDB Atlas & Mongoose
              </li>
              <li className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
                Google Gemini AI Service
              </li>
              <li className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
                Socket.IO Realtime Events
              </li>
              <li className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
                Google Maps & Places Geocoding
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 border-t border-surface-border flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-content-secondary">
          <div>
            © {new Date().getFullYear()} DriveNPark Technologies. All rights reserved.
          </div>
          <div className="flex items-center gap-4">
            <span>Marketplace Terms</span>
            <span>•</span>
            <span>Privacy Policy</span>
            <span>•</span>
            <span>Safety Guidelines</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
