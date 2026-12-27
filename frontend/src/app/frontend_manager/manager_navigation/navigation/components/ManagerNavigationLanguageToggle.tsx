'use client';
// RESPONSIBILITY: Accessible EN / HI locale switcher persisting NEXT_LOCALE cookie and refreshing RSC messages for the manager portal.
// FLOW: ManagerNavigationHeader -> ManagerNavigationLanguageToggle -> NEXT_LOCALE cookie -> router.refresh()

import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

interface ManagerNavigationLanguageToggleProps {
  variant?: 'compact' | 'menu';
  className?: string;
}

const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function ManagerNavigationLanguageToggle({
  variant = 'compact',
  className = '',
}: ManagerNavigationLanguageToggleProps) {
  const locale = useLocale();
  const router = useRouter();
  const tManagerUi = useTranslations('manager.manager_navigation.ui');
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

  if (variant === 'menu') {
    const label = tManagerUi('language_label');
    return (
      <div className={`mgr-profile-info-row ${className}`}>
        <span className="mgr-profile-info-label">{label}</span>
        <div
          className="inline-flex rounded-md border border-border bg-input p-0.5"
          role="group"
          aria-label={label}
        >
          <button
            type="button"
            data-testid="manager_navigation-language-toggle-en"
            disabled={isPending}
            onClick={() => switchLocale('en')}
            aria-pressed={!isHindi}
            className={`min-h-11 min-w-11 rounded px-2.5 text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors disabled:opacity-60 ${!isHindi ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'}`}
          >
            EN
          </button>
          <button
            type="button"
            data-testid="manager_navigation-language-toggle-hi"
            disabled={isPending}
            onClick={() => switchLocale('hi')}
            aria-pressed={isHindi}
            className={`min-h-11 min-w-11 rounded px-2.5 text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors disabled:opacity-60 ${isHindi ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'}`}
          >
            हिं
          </button>
        </div>
      </div>
    );
  }

  const nextLocale = isHindi ? 'en' : 'hi';
  const ariaLabel = isHindi
    ? tManagerUi('switch_to_english')
    : tManagerUi('switch_to_hindi');

  return (
    <button
      type="button"
      data-testid="manager_navigation-language-toggle"
      disabled={isPending}
      onClick={() => switchLocale(nextLocale)}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md border border-border bg-input px-2 text-xs font-semibold text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors disabled:opacity-60 ${className}`}
    >
      {isHindi ? 'EN' : 'हिं'}
    </button>
  );
}
