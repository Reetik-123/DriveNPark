import React, { useState } from 'react';
import { Outlet, useSearchParams } from 'react-router-dom';
import { AdminSidebar } from '../components/admin/AdminSidebar';
import { AdminTopbar } from '../components/admin/AdminTopbar';

export const AdminLayout = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';

  const handleTabChange = (newTab) => {
    setSearchParams({ tab: newTab });
  };

  return (
    <div
      className="flex min-h-screen bg-[#F8FAFC] text-[#0F172A] selection:bg-[#4F46E5] selection:text-white"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <AdminSidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        activeTab={activeTab}
        onTabChange={handleTabChange}
      />

      <div className="flex-1 flex flex-col min-w-0 bg-[#F8FAFC]">
        <AdminTopbar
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

export default AdminLayout;
