'use client';

import '@/app/frontend_manager/components/ManagerLoader.css';
import { Loader2 } from 'lucide-react';
import React from 'react';

export type LoaderSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type LoaderVariant = 'default' | 'contra' | 'flip' | 'breath';
export type LoaderIcon = string;

export interface ManagerLoaderProps {
  size?: LoaderSize;
  variant?: LoaderVariant;
  icon?: LoaderIcon;
  label?: string;
  className?: string;
}

export function ManagerLoader({ size = 'md', label, className = '' }: ManagerLoaderProps) {
  return (
    <div className={`library-loader-box library-loader-box--${size} inline-flex items-center justify-center ${className}`}>
      <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin text-primary-text" aria-hidden="true" />
      {label ? <span className="sr-only">{label}</span> : null}
    </div>
  );
}

export function ManagerPageLoader({ size, label, className }: ManagerLoaderProps) {
  return (
    <div className="flex min-h-48 w-full items-center justify-center p-6">
      <ManagerLoader size={size} label={label} className={className} />
    </div>
  );
}

export const LibraryLoader = ManagerLoader;

export function ButtonLoader({ className = '' }: { className?: string; size?: LoaderSize; icon?: LoaderIcon }) {
  return <Loader2 size={18} strokeWidth={2} className={`motion-safe:animate-spin ${className}`} aria-hidden="true" />;
}
