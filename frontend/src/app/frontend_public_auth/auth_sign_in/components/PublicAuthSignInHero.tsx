// RESPONSIBILITY: Renders the desktop Library OS hero panel with semantic tokens and localized copy.
'use client';

import { BookOpen } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** Displays the desktop Library OS multi-branch hero brand panel for Sign In. */
export default function PublicAuthSignInHero() {
  const t = useTranslations('AUTH');

  return (
    <section className="relative z-10 hidden min-h-screen flex-col justify-between border-e border-border bg-card p-8 lg:flex lg:w-7/12 xl:w-1/2 xl:p-12">
      <div className="flex items-center gap-3">
        <span
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary shadow-card"
          aria-hidden="true"
        >
          <BookOpen size={18} strokeWidth={2} className="text-on-primary" />
        </span>
        <span className="text-xl font-extrabold tracking-tight text-text-primary">
          {t('BRAND')}
        </span>
      </div>

      <div className="my-auto max-w-xl space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-primary-subtle px-3.5 py-1.5 text-xs font-semibold text-primary-text shadow-card">
          <span className="h-1.5 w-1.5 rounded-full bg-info motion-safe:animate-pulse" aria-hidden="true" />
          <span>{t('LOGIN.eyebrow')}</span>
        </div>

        <div className="space-y-3">
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-text-primary xl:text-4xl">
            {t('LOGIN.heading')}
            <br />
            <span className="text-primary-text">{t('LOGIN.headingHighlight')}</span>
          </h2>

          <p className="text-sm leading-relaxed text-text-secondary xl:text-base">
            {t('LOGIN.description')}
          </p>
        </div>

        <div className="pt-1">
          <div className="inline-flex items-center gap-2.5 rounded-xl border border-border bg-primary-subtle px-4 py-2.5 text-xs font-bold text-primary-text shadow-card">
            <span className="flex h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
            <span>{t('LOGIN.heroBadge')}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-3 text-xs text-text-secondary">
        <p>&copy; {new Date().getFullYear()} {t('LOGIN.copyrightNotice')}</p>
        <span className="text-xs text-text-secondary">{t('LOGIN.footerPlatform')}</span>
      </div>
    </section>
  );
}
