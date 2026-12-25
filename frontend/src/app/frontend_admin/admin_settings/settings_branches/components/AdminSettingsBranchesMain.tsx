'use client';

import AdminSettingsBranchesPanel from '@/app/frontend_admin/admin_settings/settings_branches/components/AdminSettingsBranchesPanel';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { Building2, Info } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function AdminSettingsBranchesMain() {
  const t = useTranslations('ADMIN_BRANCHES');

  return (
    <AdminErrorBoundary
      title={t('ROUTE_ERROR_TITLE')}
      description={t('ROUTE_ERROR_DESCRIPTION')}
      retryLabel={t('ROUTE_ERROR_RETRY')}
    >
      <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
        <header className="relative flex flex-col gap-3 rounded-2xl border border-border bg-card p-6 shadow-card sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border-focus bg-primary-subtle px-3 py-1 text-xs font-semibold text-primary-text">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t('HEADER_BADGE')}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">{t('PAGE_TITLE')}</h1>
            <p className="text-sm text-text-secondary">{t('PAGE_SUBTITLE')}</p>
          </div>
        </header>

        <div role="note" data-testid="admin_branches-superadmin-creation-note" className="flex items-start gap-2.5 rounded-xl border border-info bg-info-bg px-4 py-3 text-xs sm:text-sm text-info-text">
          <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{typeof t.has === 'function' && t.has('SUPERADMIN_BRANCH_CREATION_NOTE') ? t('SUPERADMIN_BRANCH_CREATION_NOTE') : 'New branches are created centrally by SuperAdmin. You can update timings, capacity, contact info, and active status here.'}</span>
        </div>

        <AdminSettingsBranchesPanel />
      </div>
    </AdminErrorBoundary>
  );
}
