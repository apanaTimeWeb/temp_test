'use client';
// RESPONSIBILITY: Provides localized route-segment recovery for Admin Blacklist.
// DATA FLOW: Next.js error boundary -> reportAdminError -> user-triggered reset().

import { reportAdminError } from '@/lib/errorMonitoring';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

export default function AdminMembersBlacklistError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations('ADMIN_BLACKLIST');

  useEffect(() => {
    reportAdminError(error, { module: 'admin_members/members_blacklist', digest: error.digest });
  }, [error]);

  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center rounded-2xl border border-border bg-card shadow-card" role="alert">
      <h2 className="text-base font-semibold text-text-primary">{t('ERROR_TITLE')}</h2>
      <p className="text-sm text-text-secondary max-w-md break-words">{t('ERROR_DESCRIPTION')}</p>
      <button
        type="button"
        data-testid="admin_members_members_blacklist-error-control-001"
        onClick={reset}
        className="min-h-11 rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
      >
        {t('TRY_AGAIN')}
      </button>
    </div>
  );
}
