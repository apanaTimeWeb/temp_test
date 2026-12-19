'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminAccountsDailySettlementPage inside a section-level Error Boundary.

import { AdminAccountsDailySettlementPage } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminAccountsDailySettlementMain() {
  const t = useTranslations('ADMIN_NAVIGATION');
  return (
    <AdminErrorBoundary
      title={t('ROUTE_ERROR_TITLE')}
      description={t('ROUTE_ERROR_DESCRIPTION')}
      retryLabel={t('ROUTE_ERROR_RETRY')}
    >
      <AdminAccountsDailySettlementPage />
    </AdminErrorBoundary>
  );
}
