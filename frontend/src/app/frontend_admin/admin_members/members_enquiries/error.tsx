'use client';
// RESPONSIBILITY: Provides localized route-segment recovery for Admin Enquiries.
// DATA FLOW: Next.js error boundary -> reportAdminError -> user-triggered reset().

import { reportAdminError } from '@/lib/errorMonitoring';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

export default function AdminMembersEnquiriesError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations('ADMIN_ENQUIRIES');

  useEffect(() => {
    reportAdminError(error, { module: 'admin_members/members_enquiries', digest: error.digest });
  }, [error]);

  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center rounded-2xl border border-border bg-card shadow-card" role="alert">
      <h2 className="text-base font-semibold text-text-primary">{t('ERROR_BOUNDARY.TITLE')}</h2>
      <p className="text-sm text-text-secondary max-w-md break-words">{t('ERROR_BOUNDARY.DESCRIPTION')}</p>
      <button
        type="button"
        data-testid="admin_members_members_enquiries-error-control-001"
        onClick={reset}
        className="min-h-11 rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
      >
        {t('ERROR_BOUNDARY.RETRY')}
      </button>
    </div>
  );
}
