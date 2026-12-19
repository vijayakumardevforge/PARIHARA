import React from 'react';

export function BrandLogo({ dark = false, size = 'md' }) {
  const iconSize = size === 'lg' ? 40 : size === 'sm' ? 28 : 34;
  const fontSize = size === 'lg' ? 24 : size === 'sm' ? 16 : 20;

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <svg width={iconSize} height={iconSize} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        {/* Heart */}
        <path
          d="M24 27C24 27 15.5 21.6 15.5 15.2C15.5 12.1 18 9.8 20.8 9.8C22.4 9.8 23.4 10.7 24 11.7C24.6 10.7 25.6 9.8 27.2 9.8C30 9.8 32.5 12.1 32.5 15.2C32.5 21.6 24 27 24 27Z"
          fill={dark ? '#FFFFFF' : '#F5941D'}
        />
        {/* Left caring hand */}
        <path
          d="M7 22C7 22 7.5 34.5 19.5 38.5C21.6 39.2 22.8 37.2 21.4 35.6C18.2 31.8 14.5 29 12.8 22.5C12.3 20.7 7 19.5 7 22Z"
          fill={dark ? '#93C5FD' : '#16A34A'}
        />
        {/* Right caring hand */}
        <path
          d="M41 22C41 22 40.5 34.5 28.5 38.5C26.4 39.2 25.2 37.2 26.6 35.6C29.8 31.8 33.5 29 35.2 22.5C35.7 20.7 41 19.5 41 22Z"
          fill={dark ? '#F5941D' : '#0F3A63'}
        />
      </svg>
      <span
        style={{
          fontSize,
          fontWeight: 800,
          letterSpacing: '0.04em',
          color: dark ? '#FFFFFF' : '#0F3A63',
          lineHeight: 1,
        }}
      >
        PARIHARA
      </span>
    </span>
  );
}
