import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Layers, Calendar, Coins, CheckCircle2 } from 'lucide-react';
import { HeroCurves, DarkCardCurves } from '../components/common/DecorativeCurves';

export const ForOwnersPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, role } = useAuth();

  const handleListSpace = () => {
    if (!isAuthenticated) {
      navigate('/register?role=PROVIDER');
    } else if (role === 'PROVIDER') {
      navigate('/provider/dashboard');
    } else {
      navigate('/profile');
    }
  };

  const ownerFeatures = [
    {
      title: 'List in Minutes',
      icon: Layers,
      desc: 'Add your space, set availability and pricing, and go live quickly.',
    },
    {
      title: 'Stay in Control',
      icon: Calendar,
      desc: 'Manage bookings, update availability and set your own terms.',
    },
    {
      title: 'Earn Flexibly',
      icon: Coins,
      desc: 'Monetize your unused space and generate a steady source of income.',
    },
  ];

  const greatForList = [
    'Driveways and private spaces',
    'Residential and commercial properties',
    'Short-term or long-term availability',
  ];

  return (
    <div className="min-h-screen bg-white text-neutral-900 relative overflow-hidden">
      {/* Hero Section */}
      <section className="relative pt-12 sm:pt-20 pb-16 sm:pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <HeroCurves />

        <div className="relative z-10 max-w-4xl">
          <span className="text-xs sm:text-sm font-semibold tracking-widest text-neutral-500 uppercase">
            — For Owners
          </span>

          <h1 className="text-4xl sm:text-6xl lg:text-[64px] font-bold tracking-tight text-neutral-900 leading-[1.08] mt-4">
            Turn your unused space into income.
          </h1>

          <p className="text-base sm:text-lg text-neutral-600 max-w-2xl mt-5 leading-relaxed">
            List your driveway, garage or private parking space and start earning on your own terms.
          </p>

          <div className="flex flex-wrap items-center gap-4 mt-8">
            <button
              onClick={handleListSpace}
              className="px-6 py-3 rounded-full bg-black text-white hover:bg-neutral-800 font-semibold text-sm transition-all flex items-center gap-2 group shadow-sm"
            >
              <span>List Your Space</span>
              <span className="transition-transform group-hover:translate-x-0.5">→</span>
            </button>
            <button
              onClick={() => navigate('/how-it-works')}
              className="px-6 py-3 rounded-full bg-white text-neutral-900 border border-neutral-300 hover:border-black font-semibold text-sm transition-all"
            >
              See How It Works
            </button>
          </div>
        </div>
      </section>

      {/* 3 Feature Columns */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24">
        <div className="border-t border-b border-neutral-200 py-12 sm:py-16 grid grid-cols-1 md:grid-cols-3 gap-10 sm:gap-12">
          {ownerFeatures.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-800 border border-neutral-200/60">
                  <Icon className="w-6 h-6 stroke-[1.75]" />
                </div>
                <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900">
                  {feat.title}
                </h3>
                <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* Great For Section */}
        <div className="bg-neutral-50 border border-neutral-200/80 rounded-3xl p-8 sm:p-12 lg:p-14 mt-16 sm:mt-24 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              Great For —
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-neutral-900 mt-3 leading-snug">
              Homeowners, residents and property managers.
            </h2>
          </div>

          <div className="lg:col-span-6 space-y-4">
            {greatForList.map((item) => (
              <div key={item} className="flex items-center gap-3.5">
                <div className="w-5 h-5 rounded-full border border-neutral-300 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4 text-neutral-900" />
                </div>
                <span className="text-sm sm:text-base font-medium text-neutral-800">
                  {item}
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
              Ready to monetize your parking space?
            </h2>
            <p className="text-neutral-400 text-sm sm:text-base">
              Join verified property hosts earning on DriveNPark today.
            </p>

            <div className="flex items-center justify-center pt-6">
              <button
                onClick={handleListSpace}
                className="px-6 py-3 rounded-full bg-white text-black hover:bg-neutral-200 font-semibold text-sm transition-all flex items-center gap-2 group shadow-sm"
              >
                <span>List Your Space</span>
                <span className="transition-transform group-hover:translate-x-0.5">→</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default ForOwnersPage;

