'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminAccountsFinancialReportsPage inside a section-level Error Boundary.

import { AdminAccountsFinancialReportsPage } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/components/AdminAccountsFinancialReportsPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminAccountsFinancialReportsMain() {
  const t = useTranslations('ADMIN_NAVIGATION');
  return (
    <AdminErrorBoundary
      title={t('ROUTE_ERROR_TITLE')}
      description={t('ROUTE_ERROR_DESCRIPTION')}
      retryLabel={t('ROUTE_ERROR_RETRY')}
    >
      <AdminAccountsFinancialReportsPage />
    </AdminErrorBoundary>
  );
}
