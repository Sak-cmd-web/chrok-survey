import React from 'react';

interface PlovChrokLogoProps {
  className?: string;
  size?: number;
  variant?: 'pill' | 'plain';
}

export function PlovChrokLogo({
  className = '',
  size = 34,
  variant = 'plain',
}: PlovChrokLogoProps) {
  const width = Math.round(size * 1.95);

  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/chrok-logo.png"
      alt="CHROK"
      width={width}
      height={size}
      className="object-contain select-none"
      style={{ height: `${size}px`, width: 'auto' }}
    />
  );

  if (variant === 'pill') {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-xl bg-white px-3.5 py-2 shadow-md ${className}`}
      >
        {img}
      </span>
    );
  }

  return <span className={`inline-flex items-center ${className}`}>{img}</span>;
}
