import React from 'react';

export type BadgeVariant = 'neutral' | 'amber' | 'red' | 'green' | 'grey' | 'teal';

export interface BadgeProps {
  variant?: BadgeVariant;
  dot?: boolean;
  children: React.ReactNode;
  className?: string;
  title?: string;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-[#F4F4F5] text-[#3F3F46] border-[#E4E4E7]',
  grey: 'bg-[#F4F4F5] text-[#3F3F46] border-[#E4E4E7]',
  amber: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
  red: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
  green: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]',
  teal: 'bg-[#EDF1F5] text-[#1E3A5F] border-[#CFD8E3]',
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-[#71717A]',
  grey: 'bg-[#71717A]',
  amber: 'bg-[#D97706]',
  red: 'bg-[#DC2626]',
  green: 'bg-[#16A34A]',
  teal: 'bg-[#3B6EA8]',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  dot = false,
  children,
  className = '',
  title,
}) => {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] border text-[12px] font-medium leading-4 whitespace-nowrap ${BADGE_CLASSES[variant]} ${className}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOT_CLASSES[variant]}`} />}
      <span>{children}</span>
    </span>
  );
};
