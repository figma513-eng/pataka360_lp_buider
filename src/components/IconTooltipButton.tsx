import React from 'react';

interface IconTooltipButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'title'> {
  label: string;
  tooltipAlign?: 'center' | 'left' | 'right';
  tooltipPosition?: 'bottom' | 'top' | 'right';
  children: React.ReactNode;
}

export const IconTooltipButton: React.FC<IconTooltipButtonProps> = ({
  label,
  tooltipAlign = 'center',
  tooltipPosition = 'bottom',
  className = '',
  children,
  ...rest
}) => {
  const alignClass =
    tooltipPosition === 'right'
      ? 'top-1/2 -translate-y-1/2 left-full ml-2.5'
      : tooltipAlign === 'right'
      ? 'right-0'
      : tooltipAlign === 'left'
      ? 'left-0'
      : 'left-1/2 -translate-x-1/2';

  const posClass =
    tooltipPosition === 'right'
      ? ''
      : tooltipPosition === 'top'
      ? 'bottom-full mb-2'
      : 'top-full mt-2';

  return (
    <button
      type={rest.type ?? 'button'}
      aria-label={label}
      className={`group relative inline-flex items-center justify-center cursor-pointer ${className}`}
      {...rest}
    >
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none absolute ${posClass} ${alignClass} z-50 px-2.5 py-1 rounded-lg bg-[#1F1D48] text-white text-[11px] font-medium whitespace-nowrap shadow-md opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all duration-150`}
      >
        {label}
      </span>
    </button>
  );
};
