import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  MapPin,
  Calendar,
  CreditCard,
  Layers,
  IndianRupee,
  Shield,
  Zap,
  ArrowRight,
  Search,
  SlidersHorizontal,
  Star,
  Plus,
  Minus,
  Bell,
  Check,
} from 'lucide-react';

export const LandingPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, role } = useAuth();
  const [activeTab, setActiveTab] = useState('map'); // 'map' | 'list'
  const [heroQuery, setHeroQuery] = useState('');

  const handleSearchSubmit = (query) => {
    if (query && query.trim()) {
      navigate(`/listings?q=${encodeURIComponent(query.trim())}`);
    } else {
      navigate('/listings');
    }
  };

  return (
    <div className="bg-white text-[#0F172A] selection:bg-[#2563EB] selection:text-white font-sans antialiased overflow-x-hidden">
      {/* ======================================================== */}
      {/* SECTION 2: HERO SECTION (WARM ALABASTER + COBALT CTA)    */}
      {/* ======================================================== */}
      <section className="relative bg-[#F8FAFC] text-[#0F172A] pt-12 pb-20 sm:pt-20 sm:pb-28 overflow-hidden border-b border-[#E2E8F0]">
        {/* Subtle Cobalt Ambient Glow */}
        <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-[#2563EB]/[0.05] rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Content */}
            <div className="lg:col-span-5 text-left space-y-6">
              {/* Top Tagline */}
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#EFF6FF] text-[#2563EB] font-mono text-[11px] font-semibold uppercase tracking-[0.06em]">
                01 // SMART PARKING MARKETPLACE
              </span>

              {/* Main Oversized Display Headline */}
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[64px] font-extrabold tracking-[-0.03em] text-[#0F172A] leading-[1.02]">
                Find and book <br />
                parking spaces <br />
                near you.
              </h1>

              {/* Subheadline */}
              <p className="text-[#475569] text-sm sm:text-base leading-relaxed max-w-md">
                Discover available, privately owned parking spaces near your destination.
                Book in advance, pay securely, and park with confidence.
              </p>

              {/* Quick Search Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSearchSubmit(heroQuery);
                }}
                className="flex flex-col sm:flex-row gap-2 bg-white p-1.5 rounded-2xl border border-[#E2E8F0] shadow-card max-w-md"
              >
                <div className="flex items-center gap-2.5 px-3 py-2 flex-1">
                  <Search className="w-4 h-4 text-[#94A3B8] shrink-0" />
                  <input
                    type="text"
                    value={heroQuery}
                    onChange={(e) => setHeroQuery(e.target.value)}
                    placeholder="City, area, or landmark..."
                    className="w-full text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none bg-transparent"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-[10px] bg-[#2563EB] text-white hover:bg-[#1D4ED8] font-semibold text-sm transition-all inline-flex items-center justify-center gap-1.5 shrink-0"
                >
                  <span>Search Spaces</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Secondary Action */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (isAuthenticated && role === 'PROVIDER') {
                      navigate('/provider/dashboard');
                    } else if (isAuthenticated) {
                      navigate('/profile');
                    } else {
                      navigate('/register');
                    }
                  }}
                  className="px-5 py-2.5 rounded-[10px] bg-white border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F1F5F9] font-semibold text-xs sm:text-sm transition-all"
                >
                  List Your Space
                </button>
              </div>

              {/* Hairline Architectural Spec Strip */}
              <div className="pt-5 mt-2 border-t border-[#E2E8F0] grid grid-cols-3 gap-4">
                <div>
                  <span className="font-mono text-[10px] text-[#94A3B8] block">01 // BOOKING</span>
                  <span className="text-xs font-semibold text-[#0F172A]">Instant Reserve</span>
                </div>
                <div>
                  <span className="font-mono text-[10px] text-[#94A3B8] block">02 // TRUST</span>
                  <span className="text-xs font-semibold text-[#0F172A]">Verified Hosts</span>
                </div>
                <div>
                  <span className="font-mono text-[10px] text-[#94A3B8] block">03 // PRICING</span>
                  <span className="text-xs font-semibold text-[#0F172A]">AI Fair Rates</span>
                </div>
              </div>
            </div>

            {/* Right Laptop Mockup */}
            <div className="lg:col-span-7 flex justify-center lg:justify-end">
              <div className="relative w-full max-w-[640px]">
                {/* Laptop Display Container */}
                <div className="bg-[#1a1a1a] p-2.5 sm:p-3 rounded-t-3xl border border-white/20 shadow-2xl relative">
                  {/* Laptop Camera & Bezel */}
                  <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#333333] border border-white/10" />

                  {/* Laptop Screen Content (DriveNPark App UI) */}
                  <div className="bg-white rounded-xl overflow-hidden text-neutral-900 border border-neutral-200 text-left select-none shadow-inner">
                    {/* App Internal Header */}
                    <div className="bg-white px-3 sm:px-4 py-2 border-b border-neutral-200 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1.5">
                          <div className="w-5 h-5 rounded-full bg-black text-white flex items-center justify-center font-black text-[10px]">
                            P
                          </div>
                          <span className="font-bold text-[11px] tracking-tight text-black">
                            DriveNPark
                          </span>
                        </div>

                        {/* Internal Navigation */}
                        <div className="hidden sm:flex items-center gap-3 text-[11px] font-medium text-neutral-500">
                          <span className="text-black font-semibold border-b border-black pb-0.5">
                            Find Parking
                          </span>
                          <span className="hover:text-black cursor-pointer">My Bookings</span>
                          <span className="hover:text-black cursor-pointer">List Space</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Bell className="w-3.5 h-3.5 text-neutral-600" />
                        <div className="w-5 h-5 rounded-full bg-neutral-200 border border-neutral-300 flex items-center justify-center text-[10px] font-bold text-neutral-700">
                          U
                        </div>
                      </div>
                    </div>

                    {/* App Internal Search Bar */}
                    <div className="p-3 border-b border-neutral-100 bg-[#FAFAFA] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1 bg-white px-2.5 py-1.5 rounded-lg border border-neutral-200 text-xs">
                        <Search className="w-3.5 h-3.5 text-neutral-400" />
                        <span className="text-neutral-700 font-medium text-[11px]">
                          Sector 17, Chandigarh
                        </span>
                      </div>
                      <div className="p-1.5 rounded-lg border border-neutral-200 bg-white text-neutral-600">
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                      </div>
                    </div>

                    {/* App Split Content: Listings & Map */}
                    <div className="grid grid-cols-12 h-[260px] sm:h-[300px]">
                      {/* Left: Listings List */}
                      <div className="col-span-6 sm:col-span-5 p-2 sm:p-2.5 overflow-y-auto space-y-2 border-r border-neutral-200 bg-white">
                        <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider block px-1">
                          12 spaces near you
                        </span>

                        {/* Card 1 */}
                        <div
                          onClick={() => navigate('/listings?city=Chandigarh')}
                          className="p-1.5 sm:p-2 rounded-xl border border-neutral-200 hover:border-black transition-colors cursor-pointer bg-neutral-50/50 hover:bg-neutral-50 flex gap-2"
                        >
                          <div className="w-14 h-12 rounded-lg bg-neutral-200 overflow-hidden flex-shrink-0 relative">
                            <img
                              src="https://images.unsplash.com/photo-1506521781263-d8422e82f27a?auto=format&fit=crop&w=200&q=80"
                              alt="Parking Spot"
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.style.display = 'none';
                              }}
                            />
                            <div className="absolute inset-0 bg-neutral-300 -z-10 flex items-center justify-center text-[9px] text-neutral-600 font-bold">
                              P1
                            </div>
                          </div>
                          <div className="flex-1 min-w-0 text-left">
                            <h4 className="text-[11px] font-bold text-black truncate leading-tight">
                              Sector 17, Chandigarh
                            </h4>
                            <p className="text-[9px] text-neutral-500 truncate">
                              Private Parking • Covered
                            </p>
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-[9px] font-medium text-neutral-600">
                                ★ 450 m
                              </span>
                              <span className="text-[11px] font-black text-black">
                                ₹60<span className="text-[8px] font-normal text-neutral-500">/hr</span>
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Card 2 */}
                        <div
                          onClick={() => navigate('/listings?city=Chandigarh')}
                          className="p-1.5 sm:p-2 rounded-xl border border-neutral-200 hover:border-black transition-colors cursor-pointer bg-neutral-50/50 hover:bg-neutral-50 flex gap-2"
                        >
                          <div className="w-14 h-12 rounded-lg bg-neutral-200 overflow-hidden flex-shrink-0 relative">
                            <img
                              src="https://images.unsplash.com/photo-1573348722427-f1d6819fdf98?auto=format&fit=crop&w=200&q=80"
                              alt="Driveway"
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.style.display = 'none';
                              }}
                            />
                            <div className="absolute inset-0 bg-neutral-300 -z-10 flex items-center justify-center text-[9px] text-neutral-600 font-bold">
                              P2
                            </div>
                          </div>
                          <div className="flex-1 min-w-0 text-left">
                            <h4 className="text-[11px] font-bold text-black truncate leading-tight">
                              Sector 22, Chandigarh
                            </h4>
                            <p className="text-[9px] text-neutral-500 truncate">
                              Driveway • Open
                            </p>
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-[9px] font-medium text-neutral-600">
                                ★ 650 m
                              </span>
                              <span className="text-[11px] font-black text-black">
                                ₹50<span className="text-[8px] font-normal text-neutral-500">/hr</span>
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Card 3 */}
                        <div
                          onClick={() => navigate('/listings?city=Chandigarh')}
                          className="p-1.5 sm:p-2 rounded-xl border border-neutral-200 hover:border-black transition-colors cursor-pointer bg-neutral-50/50 hover:bg-neutral-50 flex gap-2"
                        >
                          <div className="w-14 h-12 rounded-lg bg-neutral-200 overflow-hidden flex-shrink-0 relative">
                            <img
                              src="https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=200&q=80"
                              alt="Garage"
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.style.display = 'none';
                              }}
                            />
                            <div className="absolute inset-0 bg-neutral-300 -z-10 flex items-center justify-center text-[9px] text-neutral-600 font-bold">
                              P3
                            </div>
                          </div>
                          <div className="flex-1 min-w-0 text-left">
                            <h4 className="text-[11px] font-bold text-black truncate leading-tight">
                              Sector 35, Chandigarh
                            </h4>
                            <p className="text-[9px] text-neutral-500 truncate">
                              Covered • Secure
                            </p>
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-[9px] font-medium text-neutral-600">
                                ★ 1.2 km
                              </span>
                              <span className="text-[11px] font-black text-black">
                                ₹70<span className="text-[8px] font-normal text-neutral-500">/hr</span>
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Right: Vector Map Mockup */}
                      <div className="col-span-6 sm:col-span-7 bg-[#F4F4F6] relative overflow-hidden flex items-center justify-center">
                        {/* Map Grid Roads */}
                        <svg
                          className="absolute inset-0 w-full h-full opacity-60 pointer-events-none"
                          viewBox="0 0 300 200"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          {/* Roads */}
                          <path d="M-10 60 H320" stroke="#E2E2E6" strokeWidth="8" />
                          <path d="M-10 140 H320" stroke="#E2E2E6" strokeWidth="12" />
                          <path d="M80 -10 V220" stroke="#E2E2E6" strokeWidth="10" />
                          <path d="M220 -10 V220" stroke="#E2E2E6" strokeWidth="8" />
                          <path d="M-10 20 L310 190" stroke="#EBEBED" strokeWidth="6" />
                          {/* Subtle Park Area */}
                          <rect x="95" y="70" width="115" height="60" rx="6" fill="#E8F1EC" />
                        </svg>

                        {/* Location Pins */}
                        {/* Pin 1 (Sector 17 - Selected Active Pin) */}
                        <div className="absolute top-[32%] left-[48%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-10 cursor-pointer">
                          <div className="w-7 h-7 rounded-full bg-black text-white flex items-center justify-center shadow-md">
                            <div className="w-2.5 h-2.5 rounded-full bg-white" />
                          </div>
                          <div className="w-1.5 h-1.5 bg-black rotate-45 -mt-1" />
                        </div>

                        {/* Pin 2 */}
                        <div className="absolute top-[20%] left-[26%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center opacity-80 cursor-pointer">
                          <div className="w-5 h-5 rounded-full bg-black text-white flex items-center justify-center shadow">
                            <div className="w-1.5 h-1.5 rounded-full bg-white" />
                          </div>
                        </div>

                        {/* Pin 3 */}
                        <div className="absolute top-[65%] left-[28%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center opacity-80 cursor-pointer">
                          <div className="w-5 h-5 rounded-full bg-black text-white flex items-center justify-center shadow">
                            <div className="w-1.5 h-1.5 rounded-full bg-white" />
                          </div>
                        </div>

                        {/* Pin 4 */}
                        <div className="absolute top-[48%] left-[75%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center opacity-80 cursor-pointer">
                          <div className="w-5 h-5 rounded-full bg-black text-white flex items-center justify-center shadow">
                            <div className="w-1.5 h-1.5 rounded-full bg-white" />
                          </div>
                        </div>

                        {/* Pin 5 */}
                        <div className="absolute top-[80%] left-[62%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center opacity-80 cursor-pointer">
                          <div className="w-5 h-5 rounded-full bg-black text-white flex items-center justify-center shadow">
                            <div className="w-1.5 h-1.5 rounded-full bg-white" />
                          </div>
                        </div>

                        {/* Zoom Controls (+ / -) */}
                        <div className="absolute bottom-2 right-2 flex flex-col bg-white rounded-md border border-neutral-200 shadow-sm overflow-hidden z-10">
                          <button
                            type="button"
                            className="w-5 h-5 flex items-center justify-center text-neutral-700 hover:bg-neutral-100 border-b border-neutral-200 text-xs font-bold"
                          >
                            +
                          </button>
                          <button
                            type="button"
                            className="w-5 h-5 flex items-center justify-center text-neutral-700 hover:bg-neutral-100 text-xs font-bold"
                          >
                            −
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Laptop Base & Notch */}
                <div className="relative mx-auto w-[108%] -left-[4%] h-3 sm:h-4 bg-gradient-to-b from-[#2a2a2a] via-[#1f1f1f] to-[#121212] rounded-b-xl border-t border-white/20 shadow-2xl">
                  {/* Laptop Open Thumb Notch */}
                  <div className="w-14 sm:w-16 h-1 bg-[#0a0a0a] rounded-b-md mx-auto" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* SECTION 3: TRANSITION STRIP (TWO WAYS HEADER)           */}
      {/* ======================================================== */}
      <section className="bg-white border-b border-neutral-200 py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-10 items-center">
            {/* Left Title */}
            <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-neutral-200 pb-4 md:pb-0 md:pr-8 text-left">
              <span className="text-xs sm:text-sm font-black tracking-widest text-neutral-900 uppercase block leading-relaxed">
                TWO WAYS TO <br />
                GET MORE FROM <br />
                PARKING SPACES
              </span>
            </div>

            {/* Right Subtitle */}
            <div className="md:col-span-8 md:pl-4 text-left">
              <p className="text-lg sm:text-2xl font-normal text-neutral-800 leading-snug">
                A simple and trusted platform that connects people who need a parking space with
                those who have one to share.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* SECTION 4: SPLIT FEATURE ("FOR RENTERS" & "FOR OWNERS") */}
      {/* ======================================================== */}
      <section className="bg-white py-16 sm:py-24 border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-start">
            {/* Column 1: Car Parking Photo */}
            <div className="lg:col-span-4">
              <div className="rounded-2xl overflow-hidden border border-neutral-200 shadow-md h-[340px] sm:h-[400px] relative bg-neutral-900 group">
                <img
                  src="https://images.unsplash.com/photo-1590674899484-d5640e854abe?auto=format&fit=crop&w=800&q=80"
                  alt="Parked Vehicle in Garage"
                  className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  onError={(e) => {
                    // Fallback to secondary image if needed
                    e.target.src =
                      'https://images.unsplash.com/photo-1506521781263-d8422e82f27a?auto=format&fit=crop&w=800&q=80';
                  }}
                />
                {/* Subtle vignette overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
              </div>
            </div>

            {/* Column 2: FOR RENTERS */}
            <div id="for-renters" className="lg:col-span-4 text-left space-y-6">
              <div>
                <span className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-neutral-500 mb-2 block">
                  FOR RENTERS
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900 tracking-tight leading-snug">
                  Park closer, <br />
                  smarter and stress-free.
                </h2>
              </div>

              <div className="space-y-6 pt-2">
                {/* Item 1 */}
                <div className="flex items-start gap-3.5">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-neutral-900 mt-0.5">
                    <MapPin className="w-5 h-5 stroke-[1.75]" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-neutral-900 leading-tight">
                      Find parking near any destination
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                      Search by location, time and duration.
                    </p>
                  </div>
                </div>

                {/* Item 2 */}
                <div className="flex items-start gap-3.5">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-neutral-900 mt-0.5">
                    <Calendar className="w-5 h-5 stroke-[1.75]" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-neutral-900 leading-tight">
                      Book in advance
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                      Reserve your space and get instant confirmation.
                    </p>
                  </div>
                </div>

                {/* Item 3 */}
                <div className="flex items-start gap-3.5">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-neutral-900 mt-0.5">
                    <CreditCard className="w-5 h-5 stroke-[1.75]" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-neutral-900 leading-tight">
                      Pay securely
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                      Use trusted online payments with a clear breakdown.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Column 3: FOR PARKING SPACE OWNERS */}
            <div id="for-owners" className="lg:col-span-4 text-left space-y-6">
              <div>
                <span className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-neutral-500 mb-2 block">
                  FOR PARKING SPACE OWNERS
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900 tracking-tight leading-snug">
                  Turn your <br />
                  unused space into income.
                </h2>
              </div>

              <div className="space-y-6 pt-2">
                {/* Item 1 */}
                <div className="flex items-start gap-3.5">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-neutral-900 mt-0.5">
                    <Layers className="w-5 h-5 stroke-[1.75]" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-neutral-900 leading-tight">
                      List your parking space
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                      Add your driveway, garage or private space with details and photos.
                    </p>
                  </div>
                </div>

                {/* Item 2 */}
                <div className="flex items-start gap-3.5">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-neutral-900 mt-0.5">
                    <Calendar className="w-5 h-5 stroke-[1.75]" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-neutral-900 leading-tight">
                      Manage availability and bookings
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                      Set your own price, choose available time slots and stay in control.
                    </p>
                  </div>
                </div>

                {/* Item 3 */}
                <div className="flex items-start gap-3.5">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-neutral-900 mt-0.5">
                    <span className="text-xl font-bold leading-none">₹</span>
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-neutral-900 leading-tight">
                      Earn on your terms
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                      Monetize the space you already own, with secure payments directly to you.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* SECTION 5: "SEARCH & DISCOVER" / "Find the right parking" */}
      {/* ======================================================== */}
      <section id="features" className="bg-[#FAFAFA] py-16 sm:py-24 border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Description */}
            <div className="lg:col-span-5 text-left space-y-4">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-neutral-500 block">
                SEARCH & DISCOVER
              </span>
              <h2 className="text-3xl sm:text-4xl lg:text-[40px] font-bold text-neutral-900 tracking-tight leading-tight">
                Find the right <br className="hidden sm:inline" />
                parking, your way.
              </h2>
              <p className="text-neutral-600 text-sm sm:text-base leading-relaxed max-w-md pt-1">
                Explore available spaces around your destination with an interactive map or a
                focused list view. Compare location, price, parking type and amenities to choose
                what fits your plan.
              </p>
            </div>

            {/* Right Card Mockup (Map & List with Toggle) */}
            <div className="lg:col-span-7">
              <div className="bg-white rounded-2xl border border-neutral-200 shadow-xl p-3 sm:p-5 text-left max-w-xl mx-auto lg:ml-auto">
                {/* Search Bar & Switch Pill Header */}
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2 flex-1 bg-neutral-50 px-3 py-2 rounded-xl border border-neutral-200 text-xs">
                    <Search className="w-3.5 h-3.5 text-neutral-400" />
                    <span className="text-neutral-800 font-medium text-xs">
                      Elante Mall, Chandigarh
                    </span>
                    <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-400 ml-auto" />
                  </div>

                  {/* [Map | List] Toggle Pill */}
                  <div className="flex items-center bg-neutral-100 p-1 rounded-xl text-xs font-medium border border-neutral-200">
                    <button
                      type="button"
                      onClick={() => setActiveTab('map')}
                      className={`px-3 py-1 rounded-lg transition-all ${
                        activeTab === 'map'
                          ? 'bg-black text-white shadow-sm font-semibold'
                          : 'text-neutral-600 hover:text-black'
                      }`}
                    >
                      Map
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('list')}
                      className={`px-3 py-1 rounded-lg transition-all ${
                        activeTab === 'list'
                          ? 'bg-black text-white shadow-sm font-semibold'
                          : 'text-neutral-600 hover:text-black'
                      }`}
                    >
                      List
                    </button>
                  </div>
                </div>

                {/* Mockup Body: Listings + Map */}
                <div className="grid grid-cols-12 rounded-xl overflow-hidden border border-neutral-200 h-[220px] sm:h-[250px]">
                  {/* Left Column: Listings */}
                  <div className="col-span-6 p-2 space-y-2 overflow-y-auto bg-white border-r border-neutral-200">
                    {/* Item 1 */}
                    <div
                      onClick={() => navigate('/listings?city=Chandigarh')}
                      className="p-1.5 rounded-lg border border-neutral-200 hover:border-black transition-colors cursor-pointer flex gap-2 items-center bg-neutral-50/50"
                    >
                      <div className="w-12 h-10 rounded bg-neutral-200 overflow-hidden flex-shrink-0">
                        <img
                          src="https://images.unsplash.com/photo-1506521781263-d8422e82f27a?auto=format&fit=crop&w=150&q=80"
                          alt="Spot"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-[10px] font-bold text-black truncate leading-tight">
                          Industrial Area, Phase 1
                        </h4>
                        <p className="text-[8px] text-neutral-500 truncate">Covered • Secure</p>
                        <div className="flex items-center justify-between text-[8px] text-neutral-600 mt-0.5">
                          <span>📍 1.1 km</span>
                          <span className="font-bold text-black">₹80/hr</span>
                        </div>
                      </div>
                    </div>

                    {/* Item 2 */}
                    <div
                      onClick={() => navigate('/listings?city=Chandigarh')}
                      className="p-1.5 rounded-lg border border-neutral-200 hover:border-black transition-colors cursor-pointer flex gap-2 items-center bg-neutral-50/50"
                    >
                      <div className="w-12 h-10 rounded bg-neutral-200 overflow-hidden flex-shrink-0">
                        <img
                          src="https://images.unsplash.com/photo-1573348722427-f1d6819fdf98?auto=format&fit=crop&w=150&q=80"
                          alt="Driveway"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-[10px] font-bold text-black truncate leading-tight">
                          Sector 34
                        </h4>
                        <p className="text-[8px] text-neutral-500 truncate">Open • Driveway</p>
                        <div className="flex items-center justify-between text-[8px] text-neutral-600 mt-0.5">
                          <span>📍 1.4 km</span>
                          <span className="font-bold text-black">₹60/hr</span>
                        </div>
                      </div>
                    </div>

                    {/* Item 3 */}
                    <div
                      onClick={() => navigate('/listings?city=Chandigarh')}
                      className="p-1.5 rounded-lg border border-neutral-200 hover:border-black transition-colors cursor-pointer flex gap-2 items-center bg-neutral-50/50"
                    >
                      <div className="w-12 h-10 rounded bg-neutral-200 overflow-hidden flex-shrink-0">
                        <img
                          src="https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=150&q=80"
                          alt="Garage"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-[10px] font-bold text-black truncate leading-tight">
                          Sector 28
                        </h4>
                        <p className="text-[8px] text-neutral-500 truncate">Covered • Gated</p>
                        <div className="flex items-center justify-between text-[8px] text-neutral-600 mt-0.5">
                          <span>📍 1.7 km</span>
                          <span className="font-bold text-black">₹70/hr</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Clean Vector Map */}
                  <div className="col-span-6 bg-[#F4F4F6] relative overflow-hidden flex items-center justify-center">
                    <svg
                      className="absolute inset-0 w-full h-full opacity-60 pointer-events-none"
                      viewBox="0 0 200 150"
                      fill="none"
                    >
                      <path d="M-10 40 H220" stroke="#E2E2E6" strokeWidth="8" />
                      <path d="M-10 100 H220" stroke="#E2E2E6" strokeWidth="10" />
                      <path d="M60 -10 V160" stroke="#E2E2E6" strokeWidth="8" />
                      <path d="M150 -10 V160" stroke="#E2E2E6" strokeWidth="10" />
                      <circle cx="110" cy="70" r="28" fill="#E8F1EC" />
                    </svg>

                    {/* Location Pin Markers */}
                    <div className="absolute top-[40%] left-[55%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                      <div className="w-6 h-6 rounded-full bg-black text-white flex items-center justify-center shadow">
                        <div className="w-2 h-2 rounded-full bg-white" />
                      </div>
                    </div>

                    <div className="absolute top-[25%] left-[30%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center opacity-80">
                      <div className="w-4 h-4 rounded-full bg-black" />
                    </div>

                    <div className="absolute top-[75%] left-[70%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center opacity-80">
                      <div className="w-4 h-4 rounded-full bg-black" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* SECTION 6: FEATURE CARDS GRID (TWO CARDS SIDE BY SIDE)  */}
      {/* ======================================================== */}
      <section id="how-it-works" className="bg-white py-14 sm:py-20 border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-12 text-left">
            {/* Card 1: Secure Booking & Payment */}
            <div className="flex items-start gap-4 p-2 sm:p-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-neutral-900 mt-1">
                <CreditCard className="w-7 h-7 stroke-[1.5]" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-bold text-neutral-900 leading-snug">
                  Secure Booking & Payment
                </h3>
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed max-w-md">
                  A seamless and reliable booking flow with transparent pricing and secure online
                  payments using trusted payment gateways.
                </p>
              </div>
            </div>

            {/* Card 2: Listing Management */}
            <div className="flex items-start gap-4 p-2 sm:p-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-neutral-900 mt-1">
                <Layers className="w-7 h-7 stroke-[1.5]" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-bold text-neutral-900 leading-snug">
                  Listing Management
                </h3>
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed max-w-md">
                  Create, update and manage your parking listing, set your pricing, availability and
                  view all bookings from a single dashboard.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* SECTION 7: "OUR PRODUCT PRINCIPLES"                      */}
      {/* ======================================================== */}
      <section id="about" className="bg-white py-16 sm:py-24 border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Header */}
            <div className="lg:col-span-6 text-left space-y-3">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-neutral-500 block">
                OUR PRODUCT PRINCIPLES
              </span>
              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-neutral-900 tracking-tight leading-tight max-w-md">
                A fair, simple and reliable parking experience.
              </h2>
            </div>

            {/* Right Stacked Principles */}
            <div className="lg:col-span-6 space-y-8 text-left">
              {/* Principle 1 */}
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-neutral-900 mt-0.5">
                  <Shield className="w-6 h-6 stroke-[1.6]" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-neutral-900 leading-snug">
                    Safety first
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-600 mt-0.5 leading-relaxed">
                    Verified users, clear booking details and secure payments.
                  </p>
                </div>
              </div>

              {/* Principle 2 */}
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-neutral-900 mt-0.5">
                  <Layers className="w-6 h-6 stroke-[1.6]" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-neutral-900 leading-snug">
                    Control and flexibility
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-600 mt-0.5 leading-relaxed">
                    Own your time, pricing and availability.
                  </p>
                </div>
              </div>

              {/* Principle 3 */}
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-neutral-900 mt-0.5">
                  <Zap className="w-6 h-6 stroke-[1.6]" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-neutral-900 leading-snug">
                    Built for real use
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-600 mt-0.5 leading-relaxed">
                    Designed for everyday parking needs — from quick visits to long stays.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* SECTION 8: BOTTOM CALL-TO-ACTION (DARK / BLACK)          */}
      {/* ======================================================== */}
      <section className="bg-[#000000] text-white py-20 sm:py-28 relative overflow-hidden">
        {/* Subtle Ambient Radial Lighting */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[300px] bg-white/[0.04] rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-6">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-tight">
            Ready to find or list a parking space?
          </h2>

          <p className="text-neutral-400 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Join DriveNPark and make parking simpler, more accessible and more productive.
          </p>

          <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/listings')}
              className="px-7 py-3.5 rounded-full bg-white text-black hover:bg-neutral-200 font-semibold text-sm transition-all inline-flex items-center gap-2 group shadow-xl"
            >
              <span>Find Parking</span>
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (isAuthenticated && role === 'PROVIDER') {
                  navigate('/provider/dashboard');
                } else if (isAuthenticated) {
                  navigate('/profile');
                } else {
                  navigate('/register');
                }
              }}
              className="px-7 py-3.5 rounded-full bg-transparent border border-white/30 text-white hover:border-white hover:bg-white/5 font-semibold text-sm transition-all"
            >
              List Your Space
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
