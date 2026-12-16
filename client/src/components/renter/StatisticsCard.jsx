import React from 'react';

export const StatisticsCard = ({ icon: Icon, title, value, sublabel }) => {
  return (
    <div className="bg-white rounded-2xl border border-neutral-200/90 p-5 sm:p-6 shadow-subtle flex flex-col justify-between transition-all hover:border-neutral-300 hover:shadow-card">
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="w-8 h-8 rounded-xl bg-neutral-100 border border-neutral-200/60 flex items-center justify-center text-neutral-800 shrink-0">
            <Icon className="w-4 h-4 stroke-[2]" />
          </div>
        )}
        <span className="text-xs sm:text-sm font-semibold text-neutral-700">
          {title}
        </span>
      </div>

      <div className="mt-4">
        <div className="text-2xl sm:text-3xl font-extrabold text-neutral-900 tracking-tight tabular-nums">
          {value !== undefined ? value : 0}
        </div>
        {sublabel && (
          <p className="text-[11px] sm:text-xs text-neutral-400 mt-1 font-medium">
            {sublabel}
          </p>
        )}
      </div>
    </div>
  );
};

export default StatisticsCard;

