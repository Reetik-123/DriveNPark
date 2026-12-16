import React from 'react';
import { Check, Clock, X, CheckCheck } from 'lucide-react';

export const BookingStatusBadge = ({ status }) => {
  const norm = String(status || '').toUpperCase();

  switch (norm) {
    case 'CONFIRMED':
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <Check className="w-3 h-3 stroke-[2.5]" />
          <span>Confirmed</span>
        </span>
      );
    case 'COMPLETED':
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-neutral-100 text-neutral-800 border border-neutral-300">
          <CheckCheck className="w-3 h-3 stroke-[2.5]" />
          <span>Completed</span>
        </span>
      );
    case 'REQUESTED':
    case 'PENDING':
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3 h-3 stroke-[2.5]" />
          <span>Requested</span>
        </span>
      );
    case 'CANCELLED':
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
          <X className="w-3 h-3 stroke-[2.5]" />
          <span>Cancelled</span>
        </span>
      );
    case 'REJECTED':
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-neutral-100 text-neutral-500 border border-neutral-200">
          <X className="w-3 h-3 stroke-[2.5]" />
          <span>Declined</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-neutral-100 text-neutral-600 border border-neutral-200">
          <span>{status}</span>
        </span>
      );
  }
};

export default BookingStatusBadge;

