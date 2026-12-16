import React from 'react';
import { Car } from 'lucide-react';

export const EmptyState = ({
  icon: Icon = Car,
  title = 'No bookings yet',
  description = "You haven't made any parking reservations yet. Find a space near you and book instantly.",
  actionText = 'Find Parking Spaces',
  onAction,
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8 sm:p-12 bg-white rounded-2xl border border-neutral-200/80">
      <div className="w-16 h-16 rounded-2xl bg-neutral-100 border border-neutral-200/60 flex items-center justify-center text-neutral-800 mb-4">
        <Icon className="w-8 h-8 stroke-[1.5]" />
      </div>

      <h3 className="text-base sm:text-lg font-bold text-neutral-900 tracking-tight">
        {title}
      </h3>

      <p className="text-xs sm:text-sm text-neutral-500 max-w-sm mt-1 leading-relaxed">
        {description}
      </p>

      {actionText && onAction && (
        <button
          onClick={onAction}
          className="mt-6 px-5 py-2.5 rounded-full bg-black text-white hover:bg-neutral-800 font-semibold text-xs sm:text-sm transition-all shadow-sm"
        >
          {actionText}
        </button>
      )}
    </div>
  );
};

export default EmptyState;

