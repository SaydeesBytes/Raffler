import { useState } from 'react';
import { getInitials } from '../constants';

interface BrandMarkProps {
  name?: string;
  logoUrl?: string;
  primaryColor?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandMark({
  name = 'Raffler',
  logoUrl,
  primaryColor = '#121619',
  size = 'md',
}: BrandMarkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const dims =
    size === 'sm' ? 'w-7 h-7 text-[11px]' : size === 'lg' ? 'w-11 h-11 text-sm' : 'w-8 h-8 text-xs';

  if (logoUrl && !imgFailed) {
    return (
      <img
        src={logoUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${dims} rounded-full object-cover border border-[#E4E6E1] bg-white shrink-0`}
      />
    );
  }

  return (
    <span
      className={`${dims} inline-flex items-center justify-center rounded-full font-display font-semibold text-white shrink-0 select-none`}
      style={{ backgroundColor: primaryColor }}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}

export function RafflerWordmark({
  className = '',
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  const fill = inverted ? '#FFFFFF' : '#121619';
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M12 1.5L13.95 9.15L21.5 12L13.95 14.85L12 22.5L10.05 14.85L2.5 12L10.05 9.15L12 1.5Z"
          fill={fill}
        />
        <circle cx="19.5" cy="4.5" r="1.4" fill={fill} opacity="0.55" />
      </svg>
      <span
        className={`font-display font-semibold text-[16px] tracking-[-0.02em] ${
          inverted ? 'text-white' : 'text-[#121619]'
        }`}
      >
        Raffler
      </span>
    </span>
  );
}
