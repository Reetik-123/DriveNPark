import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { MapPin, Calendar, CreditCard, Layers, CheckCircle2 } from 'lucide-react';
import { HeroCurves, DarkCardCurves } from '../components/common/DecorativeCurves';

export const FeaturesPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, role } = useAuth();

  const handleGetStarted = () => {
    if (isAuthenticated) {
      if (role === 'ADMIN') navigate('/admin/dashboard');
      else if (role === 'PROVIDER') navigate('/provider/dashboard');
      else navigate('/finder/dashboard');
    } else {
      navigate('/register');
    }
  };

  const handleListSpace = () => {
    if (!isAuthenticated) {
      navigate('/register?role=PROVIDER');
    } else if (role === 'PROVIDER') {
      navigate('/provider/dashboard');
    } else {
      navigate('/profile');
    }
  };

  const features = [
    {
      num: '01',
      title: 'Find the right parking space.',
      icon: MapPin,
      desc: 'Search for parking spaces near your destination and explore options that fit your time, location and budget.',
    },
    {
      num: '02',
      title: 'Book on your terms.',
      icon: Calendar,
      desc: 'Reserve a space by the hour, for a day or for a custom duration — with instant confirmation.',
    },
    {
      num: '03',
      title: 'Pay securely and easily.',
      icon: CreditCard,
      desc: 'Complete your booking with secure and reliable online payments through trusted gateways.',
    },
    {
      num: '04',
      title: 'List and manage spaces.',
      icon: Layers,
      desc: 'Rent out your driveway, garage or private space, set your availability and pricing, and manage bookings with ease.',
    },
  ];

  const whyPoints = [
    'Simple and intuitive to use',
    'Flexible for different parking needs',
    'Built with trust and reliability in mind',
  ];

  return (
    <div className="min-h-screen bg-white text-neutral-900 relative overflow-hidden">
      {/* Hero Section */}
      <section className="relative pt-12 sm:pt-20 pb-16 sm:pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <HeroCurves />

        <div className="relative z-10 max-w-4xl">
          <span className="text-xs sm:text-sm font-semibold tracking-widest text-neutral-500 uppercase">
            — Features
          </span>

          <h1 className="text-4xl sm:text-6xl lg:text-[64px] font-bold tracking-tight text-neutral-900 leading-[1.08] mt-4">
            Features that make parking simple, flexible and reliable.
          </h1>

          <p className="text-base sm:text-lg text-neutral-600 max-w-2xl mt-5 leading-relaxed">
            A focused set of capabilities to help you find, book, list and manage parking spaces with ease.
          </p>

          <div className="flex flex-wrap items-center gap-4 mt-8">
            <button
              onClick={handleGetStarted}
              className="px-6 py-3 rounded-full bg-black text-white hover:bg-neutral-800 font-semibold text-sm transition-all flex items-center gap-2 group shadow-sm"
            >
              <span>Get Started</span>
              <span className="transition-transform group-hover:translate-x-0.5">→</span>
            </button>
            <button
              onClick={() => navigate('/how-it-works')}
              className="px-6 py-3 rounded-full bg-white text-neutral-900 border border-neutral-300 hover:border-black font-semibold text-sm transition-all"
            >
              How It Works
            </button>
          </div>
        </div>
      </section>

      {/* 4 Feature Rows */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24">
        <div className="border-t border-neutral-200">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.num}
                className="border-b border-neutral-200 py-8 sm:py-12 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
              >
                {/* Number & Title */}
                <div className="md:col-span-6 flex items-start gap-4 sm:gap-6">
                  <span className="text-sm sm:text-base font-bold text-neutral-900 whitespace-nowrap pt-0.5">
                    {feat.num} —
                  </span>
                  <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-neutral-900">
                    {feat.title}
                  </h3>
                </div>

                {/* Icon & Description */}
                <div className="md:col-span-6 flex items-start gap-5">
                  <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center shrink-0 text-neutral-800 border border-neutral-200/60">
                    <Icon className="w-6 h-6 stroke-[1.75]" />
                  </div>
                  <p className="text-sm sm:text-base text-neutral-600 leading-relaxed pt-1">
                    {feat.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Why DriveNPark Section */}
        <div className="bg-neutral-50 border border-neutral-200/80 rounded-3xl p-8 sm:p-12 lg:p-14 mt-16 sm:mt-24 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              Why DriveNPark —
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-neutral-900 mt-3 leading-snug">
              A better parking experience for everyone.
            </h2>
          </div>

          <div className="lg:col-span-6 space-y-4">
            {whyPoints.map((point) => (
              <div key={point} className="flex items-center gap-3.5">
                <div className="w-5 h-5 rounded-full border border-neutral-300 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4 text-neutral-900" />
                </div>
                <span className="text-sm sm:text-base font-medium text-neutral-800">
                  {point}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Dark CTA Card */}
        <div className="bg-[#000000] text-white rounded-3xl p-8 sm:p-14 text-center mt-20 relative overflow-hidden">
          <DarkCardCurves />

          <div className="relative z-10 max-w-2xl mx-auto space-y-3">
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
              Ready to experience DriveNPark?
            </h2>
            <p className="text-neutral-400 text-sm sm:text-base">
              Find a parking space or list your own today.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-6">
              <button
                onClick={() => navigate('/listings')}
                className="px-6 py-3 rounded-full bg-white text-black hover:bg-neutral-200 font-semibold text-sm transition-all flex items-center gap-2 group shadow-sm"
              >
                <span>Find Parking</span>
                <span className="transition-transform group-hover:translate-x-0.5">→</span>
              </button>
              <button
                onClick={handleListSpace}
                className="px-6 py-3 rounded-full bg-transparent text-white border border-white/20 hover:border-white/50 font-semibold text-sm transition-all"
              >
                List Your Space
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default FeaturesPage;

