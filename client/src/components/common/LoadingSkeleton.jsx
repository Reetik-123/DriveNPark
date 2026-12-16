import React from 'react';

export const LoadingSkeleton = ({ count = 3, type = 'card' }) => {
  if (type === 'card') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-surface-border bg-white p-5 space-y-4 shadow-subtle"
          >
            <div className="h-40 bg-surface-secondary rounded-xl w-full" />
            <div className="space-y-2">
              <div className="h-4 bg-surface-secondary rounded w-3/4" />
              <div className="h-3 bg-surface-secondary rounded w-1/2" />
            </div>
            <div className="pt-2 flex items-center justify-between">
              <div className="h-5 bg-surface-secondary rounded w-16" />
              <div className="h-8 bg-surface-secondary rounded-lg w-24" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (type === 'table') {
    return (
      <div className="rounded-2xl border border-surface-border bg-white p-5 space-y-3 shadow-subtle animate-pulse">
        <div className="h-6 bg-surface-secondary rounded w-1/4 mb-4" />
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="flex items-center justify-between py-2.5 border-b border-surface-border/60">
            <div className="h-4 bg-surface-secondary rounded w-1/3" />
            <div className="h-4 bg-surface-secondary rounded w-1/6" />
            <div className="h-4 bg-surface-secondary rounded w-1/5" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-12 bg-surface-secondary rounded-xl w-full" />
      ))}
    </div>
  );
};

export default LoadingSkeleton;

