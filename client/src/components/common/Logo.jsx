import React from 'react';
import { Link } from 'react-router-dom';

export const Logo = ({
  variant = 'full',
  size = 'md',
  link = true,
  isDark = false,
  className = '',
}) => {
  const sizeMap = {
    sm: { icon: 'w-7 h-7 rounded-[8px] text-sm', text: 'text-[14px]', sub: 'text-[9px]' },
    md: { icon: 'w-9 h-9 rounded-[10px] text-base', text: 'text-[15px]', sub: 'text-[10px]' },
    lg: { icon: 'w-10 h-10 rounded-[11px] text-lg', text: 'text-[17px]', sub: 'text-[10px]' },
    xl: { icon: 'w-12 h-12 rounded-[13px] text-xl', text: 'text-[20px]', sub: 'text-[11px]' },
  };

  const currentSize = sizeMap[size] || sizeMap.md;

  const content = (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <div
        className={`${currentSize.icon} bg-[#2563EB] text-white flex items-center justify-center font-extrabold shadow-sm shrink-0 transition-transform duration-200 group-hover:scale-105`}
        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
      >
        P
      </div>
      {variant === 'full' && (
        <div className="flex flex-col leading-tight">
          <span
            className={`font-bold tracking-[-0.02em] ${
              isDark ? 'text-white' : 'text-[#0F172A]'
            } ${currentSize.text}`}
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            DriveNPark
          </span>
          <span
            className={`font-semibold tracking-[0.14em] uppercase ${
              isDark ? 'text-slate-300' : 'text-[#64748B]'
            } ${currentSize.sub}`}
          >
            SMART MOBILITY
          </span>
        </div>
      )}
    </div>
  );

  if (link) {
    return (
      <Link to="/" className="group inline-flex items-center focus:outline-none">
        {content}
      </Link>
    );
  }

  return content;
};

export default Logo;
