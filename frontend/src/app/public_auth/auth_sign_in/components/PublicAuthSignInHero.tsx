'use client';

import { BookOpen } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** Displays the desktop LibraryOS multi-branch hero brand panel for Sign In. */
export default function PublicAuthSignInHero() {
  const t = useTranslations('AUTH');

  return (
    <section className="hidden lg:flex lg:w-7/12 xl:w-1/2 flex-col justify-between p-8 xl:p-12 h-full glass-left relative z-10">
      <div className="flex items-center gap-3">
        <span className="brand-logo-mark" aria-hidden="true">
          <BookOpen size={18} strokeWidth={2.2} className="text-on-primary drop-shadow-xs" />
        </span>
        <span className="text-xl font-extrabold tracking-tight text-text-primary flex items-center">
          <span>Library</span>
          <span className="text-primary-text font-black ml-0.5">OS</span>
        </span>
      </div>

      <div className="max-w-xl space-y-6 my-auto">
        <div className="inline-flex items-center gap-2 bg-primary-subtle border border-border text-primary-text text-xs font-semibold px-3.5 py-1.5 rounded-full shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-info motion-safe:animate-pulse" />
          {t('LOGIN.eyebrow')}
        </div>

        <div className="space-y-3">
          <h1 className="text-3xl xl:text-4xl font-extrabold tracking-tight text-text-primary leading-tight">
            {t('LOGIN.heading')}
            <br />
            <span className="text-primary-text">{t('LOGIN.headingHighlight')}</span>
          </h1>

          <p className="text-secondary text-sm xl:text-base leading-relaxed">
            {t('LOGIN.description')}
          </p>
        </div>

        <div className="pt-1">
          <div className="inline-flex items-center gap-2.5 rounded-xl border border-border bg-primary-subtle px-4 py-2.5 text-xs font-bold text-primary-text shadow-sm">
            <span className="auth-hero-orb-glow flex h-2 w-2 rounded-full bg-primary" />
            <span>{t('LOGIN.heroBadge')}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-secondary pt-3">
        <p>&copy; {new Date().getFullYear()} {t('LOGIN.copyrightNotice')}</p>
        <span className="text-xs text-secondary">{t('LOGIN.footerPlatform')}</span>
      </div>
    </section>
  );
}
