import React from 'react';
import Button from './Button';

export const EmptyState = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  className = '',
}) => {
  return (
    <div
      className={`text-center py-12 px-4 rounded-2xl bg-white border border-surface-border shadow-subtle max-w-lg mx-auto ${className}`}
    >
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-500 border border-brand-100 flex items-center justify-center mx-auto mb-4">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h4 className="text-sm sm:text-base font-bold text-content-primary mb-1">
        {title}
      </h4>
      {description && (
        <p className="text-xs text-content-secondary max-w-sm mx-auto mb-5 leading-relaxed">
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <Button onClick={onAction} size="sm">
          {actionLabel}
        </Button>
      )}
    </div>
  );
};

export default EmptyState;

