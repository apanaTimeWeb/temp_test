'use client';

import { renderAppLoaderIcon, type LoaderIcon } from '@/components/ui/loader/AppLoaderIcons';

export type { LoaderIcon };
export type LoaderSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type LoaderVariant = 'default' | 'flip' | 'contra' | 'breath';

export interface AppLoaderProps {
  size?: LoaderSize | number;
  icon?: LoaderIcon;
  variant?: LoaderVariant;
  className?: string;
  label?: string;
  hideAura?: boolean;
  color?: string;
}

export type LibraryLoaderProps = AppLoaderProps;

const SIZE_MAP: Record<LoaderSize, number> = {
  xs: 20,
  sm: 40,
  md: 64,
  lg: 96,
  xl: 112,
};

export function AppLoader({
  size = 'md',
  icon = 'book',
  variant = 'contra',
  className = '',
  label = 'Loading',
  hideAura = false,
  color,
}: AppLoaderProps) {
  const pixelSize = typeof size === 'number' ? size : SIZE_MAP[size] ?? 64;
  const isXs = pixelSize <= 24;
  const variantClass = variant !== 'default' ? ` ${variant}` : '';

  return (
    <div
      className={`library-loader-box${variantClass} ${className}`.trim()}
      style={{ width: pixelSize, height: pixelSize }}
      role="status"
      aria-label={label}
    >
      <span className="sr-only">{label}</span>

      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <linearGradient id="libGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="50%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#A78BFA" />
          </linearGradient>
        </defs>
      </svg>

      {!hideAura && !isXs && <div className="loader-aura" aria-hidden="true" />}

      <svg className="loader-ring" viewBox="0 0 100 100" fill="none" aria-hidden="true">
        <circle cx="50" cy="50" r="44" stroke="#6366F1" strokeWidth="2.5" strokeDasharray="4 6" opacity="0.35" vectorEffect="non-scaling-stroke" />
        <circle cx="50" cy="50" r="44" stroke="url(#libGrad)" strokeWidth="3.2" strokeLinecap="round" strokeDasharray="95 180" vectorEffect="non-scaling-stroke" />
      </svg>
      <svg className="inner-svg" viewBox="0 0 100 100" fill="none" aria-hidden="true">
        <circle cx="50" cy="50" r="35" stroke="#22D3EE" strokeWidth="1.8" strokeDasharray="6 10" opacity="0.75" vectorEffect="non-scaling-stroke" />
      </svg>

      <div className={`loader-icon ${color ?? ''}`.trim()} aria-hidden="true">
        {renderAppLoaderIcon(icon)}
      </div>
    </div>
  );
}

export const LibraryLoader = AppLoader;

export function ButtonLoader({ icon = 'book', className = '' }: { icon?: LoaderIcon; className?: string }) {
  return <AppLoader size="xs" icon={icon} hideAura={true} className={`shrink-0 ${className}`.trim()} />;
}

export function SectionLoader({ icon = 'search', className = '' }: { icon?: LoaderIcon; className?: string }) {
  return (
    <div className={`flex items-center justify-center p-6 ${className}`.trim()} role="status" aria-label="Loading">
      <AppLoader size="sm" icon={icon} />
    </div>
  );
}

export function ProcessingLoader({ icon = 'fine', className = '' }: { icon?: LoaderIcon; className?: string }) {
  return (
    <div className={`processing ${className}`.trim()} role="status" aria-label="Loading">
      <AppLoader size="sm" icon={icon} />
    </div>
  );
}

export function ManagerPageLoader({
  size = 'md',
  icon = 'library',
  variant = 'default',
  className = '',
}: {
  size?: LoaderSize | number;
  icon?: LoaderIcon;
  variant?: LoaderVariant;
  className?: string;
  title?: string;
}) {
  return (
    <main
      className={`min-h-[60vh] flex items-center justify-center p-8 w-full ${className}`.trim()}
      role="status"
      aria-label="Loading"
    >
      <AppLoader size={size} icon={icon} variant={variant} />
    </main>
  );
}

export default AppLoader;
