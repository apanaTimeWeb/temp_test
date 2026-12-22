// RESPONSIBILITY: Full-screen transition overlay blocking double actions while redirecting after sign-in.
'use client';

import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** Translucent z-30 overlay shown briefly while redirecting after successful sign-in. */
export default function PublicAuthSignInBlockerOverlay() {
  const t = useTranslations('AUTH');

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm"
      role="status"
      aria-live="polite"
      aria-label={t('loading.label')}
    >
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-8 py-6 shadow-dialog">
        <Loader2
          size={28}
          strokeWidth={2}
          className="text-primary-text motion-safe:animate-spin motion-reduce:hidden"
          aria-hidden="true"
        />
        <span className="text-sm font-semibold text-text-primary">{t('loading.label')}</span>
      </div>
    </div>
  );
}
