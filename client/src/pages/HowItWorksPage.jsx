import React from 'react';
import { User, Store, MapPin, Calendar, Car, Plus, SlidersHorizontal, Coins } from 'lucide-react';
import { HeroCurves, BottomCurves } from '../components/common/DecorativeCurves';

export const HowItWorksPage = () => {
  const renterSteps = [
    {
      step: '01',
      title: 'Search',
      icon: MapPin,
      desc: 'Find nearby parking spaces that fit your location and time.',
    },
    {
      step: '02',
      title: 'Book',
      icon: Calendar,
      desc: 'Choose your duration and confirm your booking.',
    },
    {
      step: '03',
      title: 'Park',
      icon: Car,
      desc: 'Arrive, park and go with confidence.',
    },
  ];

  const ownerSteps = [
    {
      step: '01',
      title: 'List Your Space',
      icon: Plus,
      desc: 'Add your parking space with basic details and pricing.',
    },
    {
      step: '02',
      title: 'Manage',
      icon: SlidersHorizontal,
      desc: 'Set availability, update details and handle bookings.',
    },
    {
      step: '03',
      title: 'Earn',
      icon: Coins,
      desc: 'Get paid for the time your space is booked.',
    },
  ];

  return (
    <div className="min-h-screen bg-white text-neutral-900 relative overflow-hidden">
      {/* Hero Section */}
      <section className="relative pt-12 sm:pt-20 pb-16 sm:pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <HeroCurves />

        <div className="relative z-10 max-w-4xl">
          <span className="text-xs sm:text-sm font-semibold tracking-widest text-neutral-500 uppercase">
            — How It Works
          </span>

          <h1 className="text-4xl sm:text-6xl lg:text-[64px] font-bold tracking-tight text-neutral-900 leading-[1.08] mt-4">
            A simple process for renters and space owners.
          </h1>

          <p className="text-base sm:text-lg text-neutral-600 max-w-2xl mt-5 leading-relaxed">
            Find, book and share parking spaces in a few straightforward steps.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 sm:pb-32 relative">
        {/* For Renters Block */}
        <div className="space-y-12">
          {/* Section Header */}
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-800 border border-neutral-200/60 shrink-0">
              <User className="w-6 h-6 stroke-[1.75]" />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
                For Renters
              </h2>
              <p className="text-sm text-neutral-500 mt-0.5">
                Find and book a parking space whenever you need one.
              </p>
            </div>
          </div>

          {/* 3 Step Timeline */}
          <div className="relative">
            {/* Connecting Track Line */}
            <div className="hidden md:block absolute top-3.5 left-6 right-6 h-px bg-neutral-200 z-0" />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-10 sm:gap-8 relative z-10">
              {renterSteps.map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.step} className="flex flex-col items-start">
                    {/* Number Badge */}
                    <div className="w-7 h-7 rounded-full bg-black text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm ring-4 ring-white">
                      {step.step}
                    </div>

                    {/* Icon Container */}
                    <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-800 border border-neutral-200/60 mt-6 shrink-0">
                      <Icon className="w-6 h-6 stroke-[1.75]" />
                    </div>

                    {/* Title & Desc */}
                    <h3 className="text-lg font-bold tracking-tight text-neutral-900 mt-4">
                      {step.title}
                    </h3>
                    <p className="text-sm text-neutral-600 leading-relaxed mt-1.5">
                      {step.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="border-b border-neutral-200 my-16 sm:my-20" />

        {/* For Owners Block */}
        <div className="space-y-12">
          {/* Section Header */}
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-800 border border-neutral-200/60 shrink-0">
              <Store className="w-6 h-6 stroke-[1.75]" />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
                For Owners
              </h2>
              <p className="text-sm text-neutral-500 mt-0.5">
                List your space and earn from the parking you aren't using.
              </p>
            </div>
          </div>

          {/* 3 Step Timeline */}
          <div className="relative">
            {/* Connecting Track Line */}
            <div className="hidden md:block absolute top-3.5 left-6 right-6 h-px bg-neutral-200 z-0" />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-10 sm:gap-8 relative z-10">
              {ownerSteps.map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.step} className="flex flex-col items-start">
                    {/* Number Badge */}
                    <div className="w-7 h-7 rounded-full bg-black text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm ring-4 ring-white">
                      {step.step}
                    </div>

                    {/* Icon Container */}
                    <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-800 border border-neutral-200/60 mt-6 shrink-0">
                      <Icon className="w-6 h-6 stroke-[1.75]" />
                    </div>

                    {/* Title & Desc */}
                    <h3 className="text-lg font-bold tracking-tight text-neutral-900 mt-4">
                      {step.title}
                    </h3>
                    <p className="text-sm text-neutral-600 leading-relaxed mt-1.5">
                      {step.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Closing Statement */}
        <div className="relative mt-24 sm:mt-32 pt-8">
          <BottomCurves />
          <div className="border-l-2 border-black pl-6 sm:pl-8 py-2 relative z-10">
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-neutral-900">
              That's it.
            </h2>
            <p className="text-base sm:text-lg text-neutral-600 mt-3 max-w-xl">
              A simple and reliable way to park and earn.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HowItWorksPage;

