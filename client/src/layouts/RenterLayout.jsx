import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { PanelLeft } from 'lucide-react';
import Navbar from '../components/Navbar';
import RenterSidebar from '../components/renter/RenterSidebar';
import { HeroCurves } from '../components/common/DecorativeCurves';

export const RenterLayout = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex flex-col min-h-screen bg-white text-neutral-900 selection:bg-neutral-900 selection:text-white">
      {/* Unified Homepage Top Navbar */}
      <Navbar />

      {/* Below Navbar: Left Sidebar + Right Content */}
      <div className="flex-1 flex min-w-0">
        <RenterSidebar
          isOpen={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
        />

        <main className="flex-1 min-w-0 relative overflow-x-hidden bg-white">
          <HeroCurves />

          {/* Mobile Sidebar Trigger */}
          <div className="lg:hidden relative z-10 px-4 pt-4">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-neutral-200 bg-white text-xs font-semibold text-neutral-800 hover:border-black transition-colors shadow-xs"
            >
              <PanelLeft className="w-4 h-4" />
              <span>Finder Menu</span>
            </button>
          </div>

          <div className="relative z-10">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default RenterLayout;
