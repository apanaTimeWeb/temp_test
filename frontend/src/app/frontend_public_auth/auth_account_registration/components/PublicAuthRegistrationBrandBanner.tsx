// RESPONSIBILITY: Renders the localized top brand badge and tagline banner for account registration.
'use client';

import { BookOpen, CheckCircle2 } from 'lucide-react';
import type { PublicAuthRegistrationBrandBannerProps } from '@/app/frontend_public_auth/auth_account_registration/types/public_auth_registration.types';

/** Localized brand identity badge displayed above the account registration card. */
export default function PublicAuthRegistrationBrandBanner({
  brandName,
  tagline,
}: PublicAuthRegistrationBrandBannerProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2">
      <div className="flex items-center gap-3">
        <div className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-primary shadow-card">
          <BookOpen size={18} strokeWidth={2} className="text-on-primary" aria-hidden="true" />
        </div>
        <span className="text-2xl font-black tracking-tight text-text-primary">{brandName}</span>
      </div>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-primary-subtle px-3 py-1 text-xs font-semibold text-primary-text">
        <CheckCircle2 size={18} strokeWidth={2} className="shrink-0 text-primary-text" aria-hidden="true" />
        {tagline}
      </span>
    </div>
  );
}
