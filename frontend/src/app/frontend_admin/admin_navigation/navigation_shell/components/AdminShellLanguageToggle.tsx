'use client';
// RESPONSIBILITY: Accessible EN / HI locale switcher persisting NEXT_LOCALE cookie and refreshing RSC messages.
// FLOW: AdminShellHeader | AdminShellProfileMenu -> AdminShellLanguageToggle -> NEXT_LOCALE cookie -> router.refresh()

import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

interface AdminShellLanguageToggleProps {
  variant?: 'compact' | 'menu';
  className?: string;
}

const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function AdminShellLanguageToggle({ variant = 'compact', className = '' }: AdminShellLanguageToggleProps) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations('ADMIN_SHELL');
  const [isPending, startTransition] = useTransition();
  const isHindi = locale === 'hi';

  const switchLocale = (nextLocale: 'en' | 'hi') => {
    if (nextLocale === locale || isPending) return;
    if (typeof document !== 'undefined') {
      const secure = typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `NEXT_LOCALE=${nextLocale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
    }
    startTransition(() => {
      router.refresh();
    });
  };

  const tOr = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);

  if (variant === 'menu') {
    const label = tOr('LANGUAGE_LABEL', 'Language:');
    return (
      <div className={`admin-profile-info-row ${className}`}>
        <span className="text-text-secondary">{label}</span>
        <div className="inline-flex rounded-md border border-border bg-input p-0.5" role="group" aria-label={label}>
          <button
            type="button"
            data-testid="admin_header-AdminShellHeader-control-lang-en"
            disabled={isPending}
            onClick={() => switchLocale('en')}
            aria-pressed={!isHindi}
            className={`min-h-11 min-w-11 rounded px-2.5 text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${!isHindi ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'}`}
          >
            EN
          </button>
          <button
            type="button"
            data-testid="admin_header-AdminShellHeader-control-lang-hi"
            disabled={isPending}
            onClick={() => switchLocale('hi')}
            aria-pressed={isHindi}
            className={`min-h-11 min-w-11 rounded px-2.5 text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${isHindi ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'}`}
          >
            हिं
          </button>
        </div>
      </div>
    );
  }

  const nextLocale = isHindi ? 'en' : 'hi';
  const ariaLabel = isHindi
    ? tOr('SWITCH_TO_ENGLISH', 'Switch to English')
    : tOr('SWITCH_TO_HINDI', 'Switch to Hindi');

  return (
    <button
      type="button"
      data-testid="admin_header-AdminShellHeader-control-lang"
      disabled={isPending}
      onClick={() => switchLocale(nextLocale)}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md border border-border bg-input px-2 text-xs font-semibold text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-base disabled:opacity-60 ${className}`}
    >
      {isHindi ? 'EN' : 'हिं'}
    </button>
  );
}
