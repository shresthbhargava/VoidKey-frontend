import React from 'react';

interface VoidKeyLogoProps {
  size?: number;
  className?: string;
  variant?: 'mark' | 'wordmark' | 'full';
  color?: 'dark' | 'light' | 'current';
}

export const VoidKeyMark: React.FC<{
  size?: number;
  className?: string;
  color?: string;
  accent?: string;
}> = ({
  size = 20,
  className = '',
  color = '#18181B',
  accent = '#CC4A33',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path
        d="M4.5 5.5L10.5 18.5L14.2 10.5"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.5 5.5L19.5 18.5"
        stroke={accent}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="19.5" cy="5.75" r="1.5" fill={accent} />
    </svg>
  );
};

export const VoidKeyLogo: React.FC<VoidKeyLogoProps> = ({
  size = 20,
  className = '',
  variant = 'full',
  color = 'dark',
}) => {
  const isLight = color === 'light';
  const strokeColor = isLight ? '#FFFFFF' : '#18181B';
  const accentColor = isLight ? '#F49A86' : '#CC4A33';

  if (variant === 'mark') {
    return (
      <VoidKeyMark
        size={size}
        className={className}
        color={strokeColor}
        accent={accentColor}
      />
    );
  }

  if (variant === 'wordmark') {
    return (
      <span
        className={`font-sans tracking-[-0.03em] font-semibold text-[16px] select-none ${
          isLight ? 'text-white' : 'text-[#18181B]'
        } ${className}`}
      >
        voidkey
      </span>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2 select-none ${className}`}>
      <VoidKeyMark size={size} color={strokeColor} accent={accentColor} />
      <span
        className={`font-sans tracking-[-0.03em] font-semibold text-[16px] leading-none ${
          isLight ? 'text-white' : 'text-[#18181B]'
        }`}
      >
        VoidKey
      </span>
    </div>
  );
};

export default VoidKeyLogo;
