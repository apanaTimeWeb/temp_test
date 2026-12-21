// RESPONSIBILITY: Renders the localized brand header shown above the password reset card.
'use client';

import { BookOpen } from 'lucide-react';

/** Top localized brand identity badge displayed above the password reset card. */
export default function PublicAuthPasswordResetBrandBanner({ brandName }: { brandName: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-primary shadow-card">
          <BookOpen size={18} strokeWidth={2} className="text-on-primary" aria-hidden="true" />
        </div>
        <span className="text-2xl font-black tracking-tight text-text-primary">{brandName}</span>
      </div>
    </div>
  );
}
