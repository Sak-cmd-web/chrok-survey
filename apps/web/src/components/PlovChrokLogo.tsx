import React from 'react';

interface PlovChrokLogoProps {
  className?: string;
  size?: number;
}

export function PlovChrokLogo({ className = '', size = 40 }: PlovChrokLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="48" height="48" rx="12" fill="#0A4F62" />
      <path
        d="M17 10L11 38H20L22 28H26L28 38H37L31 10H17Z"
        fill="#E2E8F0"
        fillOpacity="0.92"
      />
      <path
        d="M24 13V18M24 22V25"
        stroke="#0A4F62"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M7 31C10.5 28.5 14 28.5 17.5 31C21 33.5 24.5 33.5 28 31C31.5 28.5 35 28.5 41 31"
        stroke="#38BDF8"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M8 37C11.5 34.5 15 34.5 18.5 37C22 39.5 25.5 39.5 29 37C32.5 34.5 36 34.5 40 37"
        stroke="#7DD3FC"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
