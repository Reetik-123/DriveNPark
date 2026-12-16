import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import api from '../services/api';

export const MainLayout = () => {
  const [backendStatus, setBackendStatus] = useState(null);
  const [healthData, setHealthData] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const checkHealth = async () => {
      try {
        const response = await api.get('/health');
        if (isMounted) {
          setBackendStatus(true);
          setHealthData(response.data);
        }
      } catch (error) {
        if (isMounted) {
          setBackendStatus(false);
          setHealthData(null);
        }
      }
    };

    checkHealth();
    const interval = setInterval(checkHealth, 30000); // Check every 30s

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-surface-secondary text-content-primary selection:bg-brand-500 selection:text-white">
      <Navbar />
      <main className="flex-grow">
        <Outlet context={{ backendStatus, healthData }} />
      </main>
      <Footer />
    </div>
  );
};

export default MainLayout;
