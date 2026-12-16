import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import RenterSidebar from '../components/renter/RenterSidebar';
import RenterTopbar from '../components/renter/RenterTopbar';

export const RenterLayout = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div
      className="flex min-h-screen bg-[#F8FAFC] text-[#0F172A] selection:bg-[#2563EB] selection:text-white"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <RenterSidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 bg-[#F8FAFC]">
        <RenterTopbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default RenterLayout;
