import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Zap, Shield, Layers } from 'lucide-react';
import { HeroCurves, DarkCardCurves } from '../components/common/DecorativeCurves';

export const AboutPage = () => {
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

  const values = [
    {
      title: 'Convenience',
      icon: Zap,
      desc: 'A smooth and effortless parking experience.',
    },
    {
      title: 'Trust',
      icon: Shield,
      desc: 'A safe and reliable platform for everyone.',
    },
    {
      title: 'Efficiency',
      icon: Layers,
      desc: 'Better use of space for individuals and communities.',
    },
  ];

  return (
    <div className="min-h-screen bg-white text-neutral-900 relative overflow-hidden">
      {/* Hero Section */}
      <section className="relative pt-12 sm:pt-20 pb-16 sm:pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <HeroCurves />

        <div className="relative z-10 max-w-4xl">
          <span className="text-xs sm:text-sm font-semibold tracking-widest text-neutral-500 uppercase">
            — About DriveNPark
          </span>

          <h1 className="text-4xl sm:text-6xl lg:text-[64px] font-bold tracking-tight text-neutral-900 leading-[1.08] mt-4">
            Making parking simpler, smarter and more accessible.
          </h1>

          <p className="text-base sm:text-lg text-neutral-600 max-w-2xl mt-5 leading-relaxed">
            DriveNPark is a platform that connects people who need parking with those who have space to share.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24">
        {/* Our Purpose Section */}
        <div className="border-t border-neutral-200 pt-16 sm:pt-20 pb-16 sm:pb-20">
          <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
            Our Purpose —
          </span>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 mt-4 items-center">
            <div className="md:col-span-6">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-neutral-900 leading-tight">
                A more efficient use of urban space.
              </h2>
            </div>

            <div className="hidden md:block md:col-span-1 flex justify-center">
              <div className="w-px h-24 bg-neutral-200" />
            </div>

            <div className="md:col-span-5">
              <p className="text-base sm:text-lg text-neutral-600 leading-relaxed">
                We aim to reduce the everyday hassle of finding parking and help people make better use of existing parking spaces around them.
              </p>
            </div>
          </div>
        </div>

        {/* What We Value Section */}
        <div className="border-t border-neutral-200 pt-16 sm:pt-20 pb-16 sm:pb-20">
          <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
            What We Value —
          </span>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 sm:gap-12 mt-8">
            {values.map((val) => {
              const Icon = val.icon;
              return (
                <div key={val.title} className="space-y-3">
                  <div className="w-12 h-12 flex items-center justify-start text-neutral-900">
                    <Icon className="w-8 h-8 stroke-[1.75]" />
                  </div>
                  <h3 className="text-xl font-bold tracking-tight text-neutral-900">
                    {val.title}
                  </h3>
                  <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
                    {val.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Dark CTA Card (Split layout matching reference) */}
        <div className="bg-[#000000] text-white rounded-3xl p-8 sm:p-14 mt-12 relative overflow-hidden">
          <DarkCardCurves />

          <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-6">
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white text-center sm:text-left">
              Be a part of smarter parking.
            </h2>

            <div className="hidden sm:block w-px h-12 bg-white/20" />

            <button
              onClick={handleGetStarted}
              className="px-6 py-3 rounded-full bg-white text-black hover:bg-neutral-200 font-semibold text-sm transition-all flex items-center gap-2 group shadow-sm shrink-0"
            >
              <span>Get Started</span>
              <span className="transition-transform group-hover:translate-x-0.5">→</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AboutPage;

