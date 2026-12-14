'use client';

import React from 'react';
import { ShieldCheck } from 'lucide-react';
import '@/app/frontend_superadmin/components/SuperadminLoader.css';
import {
  SUPERADMIN_LOADER_ICONS,
  SUPERADMIN_LOADER_SIZE_CLASSES,
  type LoaderIcon,
  type LoaderSize,
  type LoaderVariant,
} from '@/app/frontend_superadmin/components/SuperadminLoaderConfig';

export type { LoaderIcon, LoaderSize, LoaderVariant };

const SuperadminGradientDefs = React.memo(function SuperadminGradientDefs() {
  return (
    <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
      <defs>
        <linearGradient id="superadminLibGrad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="var(--info)" />
          <stop offset="50%" stopColor="var(--primary)" />
          <stop offset="100%" stopColor="var(--purple-text)" />
        </linearGradient>
      </defs>
    </svg>
  );
});

export interface SuperadminLoaderProps {
  size?: LoaderSize;
  icon?: LoaderIcon | string;
  variant?: LoaderVariant;
  className?: string;
  label?: string;
  screenReaderText?: string;
}

export function SuperadminLoader({
  size = 'md',
  icon = 'shield-check',
  variant = 'contra',
  className = '',
  label = 'Loading',
  screenReaderText,
}: SuperadminLoaderProps) {
  const sizeClass = SUPERADMIN_LOADER_SIZE_CLASSES[size];
  const variantClass = variant !== 'default' ? ` ${variant}` : '';
  const Icon = SUPERADMIN_LOADER_ICONS[icon] ?? ShieldCheck;

  return (
    <div
      className={`library-loader-box ${sizeClass}${variantClass}${className ? ` ${className}` : ''}`}
      role="status"
      aria-label={label}
      aria-live="polite"
      aria-busy="true"
    >
      <span className="sr-only">{screenReaderText || label}</span>
      <SuperadminGradientDefs />
      <div className="loader-aura" aria-hidden="true" />

      <svg className="loader-ring" viewBox="0 0 100 100" fill="none" aria-hidden="true">
        <circle
          cx="50"
          cy="50"
          r="44"
          stroke="var(--primary)"
          strokeWidth="2.5"
          strokeDasharray="4 6"
          opacity="0.35"
          vectorEffect="non-scaling-stroke"
        />
        <circle
          cx="50"
          cy="50"
          r="44"
          stroke="url(#superadminLibGrad)"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeDasharray="95 180"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <svg className="inner-svg" viewBox="0 0 100 100" fill="none" aria-hidden="true">
        <circle
          cx="50"
          cy="50"
          r="35"
          stroke="var(--info)"
          strokeWidth="1.8"
          strokeDasharray="6 10"
          opacity="0.75"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <div className="loader-icon" aria-hidden="true">
        <Icon strokeWidth={2} />
      </div>
    </div>
  );
}

export { SuperadminLoader as LibraryLoader };

export interface SuperadminPageLoaderProps extends SuperadminLoaderProps {
  message?: string;
}

export function SuperadminPageLoader({
  message,
  className = '',
  label = 'Loading Superadmin Workspace...',
  size,
  icon,
  variant,
  screenReaderText,
}: SuperadminPageLoaderProps) {
  return (
    <div
      className={`min-h-[60vh] flex flex-col items-center justify-center w-full gap-4 p-8 ${className}`.trim()}
    >
      <SuperadminLoader
        label={label}
        size={size}
        icon={icon}
        variant={variant}
        screenReaderText={screenReaderText}
      />
      {message && (
        <p className="text-sm font-medium text-text-secondary tracking-wide motion-safe:animate-pulse">
          {message}
        </p>
      )}
    </div>
  );
}

export interface SuperadminButtonLoaderProps {
  icon?: LoaderIcon | string;
  variant?: LoaderVariant;
  label?: string;
  className?: string;
}

export function ButtonLoader({
  icon = 'shield-check',
  variant = 'contra',
  label = 'Loading',
  className = '',
}: SuperadminButtonLoaderProps) {
  return (
    <SuperadminLoader
      size="xs"
      icon={icon}
      variant={variant}
      label={label}
      className={`button-loader ${className}`.trim()}
    />
  );
}

export default SuperadminLoader;
