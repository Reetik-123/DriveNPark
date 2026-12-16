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
    sm: { icon: 'w-7 h-7', text: 'text-base', sub: 'text-[9px]', full: 'h-7' },
    md: { icon: 'w-8 h-8', text: 'text-lg', sub: 'text-[9px]', full: 'h-8' },
    lg: { icon: 'w-10 h-10', text: 'text-xl', sub: 'text-[10px]', full: 'h-10' },
    xl: { icon: 'w-12 h-12', text: 'text-2xl', sub: 'text-xs', full: 'h-12' },
  };

  const currentSize = sizeMap[size] || sizeMap.md;

  const IconSvg = () => (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${currentSize.icon} flex-shrink-0 transition-transform duration-200 group-hover:scale-105`}
    >
      <path
        d="M24 2C14.059 2 6 10.059 6 20C6 31.5 22 45.2 23.1 46.1C23.6 46.5 24.4 46.5 24.9 46.1C26 45.2 42 31.5 42 20C42 10.059 33.941 2 24 2Z"
        fill={isDark ? '#FFFFFF' : '#287C4B'}
      />
      <path
        d="M24 2C14.059 2 6 10.059 6 20C6 24.2 7.5 28.5 10.2 32.7C10.5 30.5 12 28.5 15 28C17 27.6 19 28 20 29C22 30.5 26 30.5 28 29C29 28 31 27.6 33 28C36 28.5 37.5 30.5 37.8 32.7C40.5 28.5 42 24.2 42 20C42 10.059 33.941 2 24 2Z"
        fill={isDark ? '#000000' : '#21683E'}
        opacity={isDark ? '0.12' : '0.35'}
      />
      {/* Stylized P */}
      <path
        d="M17 10H25.5C28.538 10 31 12.462 31 15.5C31 18.538 28.538 21 25.5 21H21.5V26H17V10ZM21.5 14V17H25.2C26.194 17 27 16.194 27 15.2C27 14.206 26.194 13.4 25.2 13.4L21.5 14Z"
        fill={isDark ? '#000000' : '#FFFFFF'}
      />
      {/* Vehicle Silhouette */}
      <g transform="translate(14, 29) scale(0.85)">
        <path
          d="M3 8L6.5 3.5C7.2 2.5 8.3 2 9.5 2H14.5C15.7 2 16.8 2.5 17.5 3.5L21 8H22.5C23.3 8 24 8.7 24 9.5V12C24 12.6 23.6 13 23 13H1C0.4 13 0 12.6 0 12V9.5C0 8.7 0.7 8 1.5 8H3Z"
          fill={isDark ? '#333333' : '#A8D5B5'}
        />
        <path d="M7.5 7.5L9.5 4H14.5L16.5 7.5H7.5Z" fill={isDark ? '#111111' : '#287C4B'} opacity="0.8" />
        <circle cx="5.5" cy="13" r="2.2" fill={isDark ? '#000000' : '#193D2B'} />
        <circle cx="18.5" cy="13" r="2.2" fill={isDark ? '#000000' : '#193D2B'} />
      </g>
    </svg>
  );

  const content = (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <IconSvg />
      {variant === 'full' && (
        <div className="flex flex-col leading-none">
          <div
            className={`font-black tracking-tight ${
              isDark ? 'text-white' : 'text-brand-dark'
            } ${currentSize.text}`}
          >
            Drive<span className={isDark ? 'text-white' : 'text-brand-500'}>N</span>Park
          </div>
          <span
            className={`font-semibold tracking-wider uppercase ${
              isDark ? 'text-neutral-400' : 'text-content-secondary'
            } ${currentSize.sub}`}
          >
            Smart Mobility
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

