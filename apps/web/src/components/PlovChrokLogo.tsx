import React from 'react';

interface PlovChrokLogoProps {
  className?: string;
  size?: number;
  tone?: 'blue' | 'white';
}

export function PlovChrokLogo({
  className = '',
  size = 44,
  tone = 'blue',
}: PlovChrokLogoProps) {
  const width = Math.round(size * 1.95);
  const src =
    tone === 'white' ? '/chrok-logo-white.png' : '/chrok-logo.png';

  return (
    <span className={`inline-flex items-center ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt="CHROK"
        width={width}
        height={size}
        className="object-contain select-none"
        style={{ height: `${size}px`, width: 'auto' }}
      />
    </span>
  );
}
