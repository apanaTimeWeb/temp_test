// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsTenantIsolationBanner.tsx
'use client';

/**
 * @file SuperadminDataRestoreOperationsTenantIsolationBanner.tsx
 * @description Informs and certifies strict Multi-Tenant Isolation during Restore operations.
 */

import React from 'react';
import { ShieldCheck, Lock, CheckCircle2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface TenantIsolationBannerProps {
  guaranteed: boolean;
}

export function SuperadminDataRestoreOperationsTenantIsolationBanner({
  guaranteed,
}: TenantIsolationBannerProps) {
  const t = useTranslations('SUPERADMIN_DATA_RESTORE_OPERATIONS');
  return (
    <div
      role="region"
      aria-label={t('isolation_aria')}
      className="p-4 rounded-xl border border-border bg-success-bg"
    >
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-card text-success-text shrink-0 border border-border">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-text-primary">
                {t('isolation_title')}
              </h2>
              {guaranteed && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-card text-success-text border border-border">
                  <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                  {t('isolation_badge')}
                </span>
              )}
            </div>
            <p className="text-xs text-text-secondary mt-1 max-w-2xl">
              {t('isolation_desc')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-text-secondary shrink-0">
          <Lock className="w-4 h-4 text-success-text" aria-hidden="true" />
          <span>{t('isolation_footer')}</span>
        </div>
      </div>
    </div>
  );
}
