import React, { useState } from 'react';
import { Outlet, useSearchParams } from 'react-router-dom';
import { ProviderSidebar } from '../components/provider/ProviderSidebar';
import { ProviderTopbar } from '../components/provider/ProviderTopbar';

export const ProviderLayout = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'dashboard';

  const handleTabChange = (newTab) => {
    setSearchParams({ tab: newTab });
  };

  return (
    <div
      className="flex min-h-screen bg-[#F8FAFC] text-[#0F172A] selection:bg-[#2563EB] selection:text-white"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      {/* Fixed 256px Left Sidebar on Desktop, Drawer on Mobile */}
      <ProviderSidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        activeTab={activeTab}
        onTabChange={handleTabChange}
      />

      {/* Right Column: Sticky 64px Utility Header + Warm Alabaster Canvas */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#F8FAFC]">
        <ProviderTopbar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          activeTab={activeTab}
        />

        <main className="flex-1 min-w-0">
          <Outlet context={{ activeTab, setActiveTab: handleTabChange }} />
        </main>
      </div>
    </div>
  );
};

export default ProviderLayout;
