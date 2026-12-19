'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminAccountsSeatGapReportPage inside a section-level Error Boundary.

import { AdminAccountsSeatGapReportPage } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/components/AdminAccountsSeatGapReportPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminAccountsSeatGapReportMain() {
  const t = useTranslations('ADMIN_NAVIGATION');
  return (
    <AdminErrorBoundary
      title={t('ROUTE_ERROR_TITLE')}
      description={t('ROUTE_ERROR_DESCRIPTION')}
      retryLabel={t('ROUTE_ERROR_RETRY')}
    >
      <AdminAccountsSeatGapReportPage />
    </AdminErrorBoundary>
  );
}
