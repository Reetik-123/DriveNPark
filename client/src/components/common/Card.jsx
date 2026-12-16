import React from 'react';

export const Card = ({
  children,
  className = '',
  hover = false,
  onClick,
  ...props
}) => {
  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-[16px] border border-[#E2E8F0] p-5 sm:p-6 shadow-subtle ${
        hover ? 'hover:shadow-card hover:border-[#CBD5E1] transition-all duration-200 cursor-pointer' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;
