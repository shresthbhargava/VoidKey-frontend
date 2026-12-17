import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#CC4A33] hover:bg-[#B23D27] text-white border border-[#CC4A33] shadow-[0_1px_2px_rgba(0,0,0,0.06)] disabled:opacity-50',
  secondary:
    'bg-white hover:bg-[#F4F4F5] text-[#18181B] border border-[#E4E4E7] shadow-[0_1px_2px_rgba(0,0,0,0.03)] disabled:opacity-50',
  ghost:
    'bg-transparent hover:bg-[#F4F4F5] text-[#52525B] hover:text-[#18181B] border border-transparent disabled:opacity-50',
  danger:
    'bg-white hover:bg-[#FEF2F2] text-[#991B1B] border border-[#E4E4E7] hover:border-[#FECACA] shadow-[0_1px_2px_rgba(0,0,0,0.03)] disabled:opacity-50',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-[13px] gap-1.5',
  md: 'h-9 px-3.5 text-[14px] gap-2',
  lg: 'h-11 px-5 text-[14px] gap-2',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'secondary', size = 'md', type = 'button', className = '', children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={`inline-flex items-center justify-center font-medium rounded-[6px] transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap select-none ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
