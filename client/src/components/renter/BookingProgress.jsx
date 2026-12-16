import React from 'react';
import { Check } from 'lucide-react';

export const BookingProgress = ({ currentStep = 1 }) => {
  const steps = [
    { num: 1, label: 'Booking Details' },
    { num: 2, label: 'Payment' },
    { num: 3, label: 'Confirmation' },
  ];

  return (
    <div className="w-full max-w-xl mx-auto py-4 select-none">
      <div className="flex items-center justify-between relative">
        {/* Horizontal connecting track line */}
        <div className="absolute top-4 left-8 right-8 h-px bg-neutral-200 z-0" />

        {steps.map((step) => {
          const isDone = currentStep > step.num;
          const isActive = currentStep === step.num;

          return (
            <div
              key={step.num}
              className="relative z-10 flex flex-col items-center gap-2"
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all ring-4 ring-white ${
                  isDone
                    ? 'bg-black text-white'
                    : isActive
                    ? 'bg-black text-white shadow-md'
                    : 'bg-white border border-neutral-300 text-neutral-400'
                }`}
              >
                {isDone ? <Check className="w-4 h-4 stroke-[2.5]" /> : step.num}
              </div>
              <span
                className={`text-xs font-semibold tracking-tight ${
                  isActive || isDone ? 'text-neutral-900' : 'text-neutral-400'
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BookingProgress;

