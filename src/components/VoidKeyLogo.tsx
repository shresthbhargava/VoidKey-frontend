import React from 'react';

interface VoidKeyLogoProps {
  size?: number;
  className?: string;
  variant?: 'mark' | 'wordmark' | 'full';
  color?: 'dark' | 'light' | 'current';
}

export const VoidKeyMark: React.FC<{ size?: number; className?: string; color?: string; background?: string }> = ({
  size = 28,
  className = '',
  color = '#0A0A0A',
  background = '#FFFFFF',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-label="VoidKey mark"
    >
      {/* Modern rounded geometric key-node icon */}
      <rect width="32" height="32" rx="8" fill={color} />
      {/* Precision keyway geometry cut in background color */}
      <path
        d="M9 10C9 8.89543 9.89543 8 11 8H21C22.1046 8 23 8.89543 23 10V14C23 15.1046 22.1046 16 21 16H18V22C18 23.1046 17.1046 24 16 24H14C12.8954 24 12 23.1046 12 22V16H11C9.89543 16 9 15.1046 9 14V10Z"
        fill={background}
      />
      {/* Center structural notch */}
      <circle cx="16" cy="12" r="2" fill={color} />
      <rect x="15" y="19" width="4" height="2" rx="1" fill={background} />
    </svg>
  );
};

export const VoidKeyLogo: React.FC<VoidKeyLogoProps> = ({
  size = 32,
  className = '',
  variant = 'full',
  color = 'dark',
}) => {
  const isLight = color === 'light';
  const markColor = isLight ? '#FFFFFF' : '#0A0A0A';
  const markBg = isLight ? '#0A0A0A' : '#FFFFFF';

  if (variant === 'mark') {
    return <VoidKeyMark size={size} className={className} color={markColor} background={markBg} />;
  }

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <VoidKeyMark size={size} color={markColor} background={markBg} />
      <div className="flex flex-col leading-none">
        <span
          className={`font-sans tracking-tight font-bold ${
            isLight ? 'text-white' : 'text-[#0A0A0A]'
          }`}
          style={{ fontSize: `${Math.max(16, size * 0.65)}px` }}
        >
          VoidKey
        </span>
        {variant === 'full' && (
          <span
            className={`font-sans text-[10px] font-medium tracking-wider uppercase mt-0.5 ${
              isLight ? 'text-neutral-400' : 'text-neutral-500'
            }`}
          >
            Forms & Logic
          </span>
        )}
      </div>
    </div>
  );
};

export default VoidKeyLogo;
