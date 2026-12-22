'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminAccountsExpensesPage inside a section-level Error Boundary.

import {
  AdminAccountsExpensesPage,
  type AdminAccountsExpensesRouteView,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/components/AdminAccountsExpensesPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminAccountsExpensesMain({
  view = 'list',
}: {
  view?: AdminAccountsExpensesRouteView;
}) {
  const t = useTranslations('ADMIN_NAVIGATION');
  return (
    <AdminErrorBoundary
      title={t('ROUTE_ERROR_TITLE')}
      description={t('ROUTE_ERROR_DESCRIPTION')}
      retryLabel={t('ROUTE_ERROR_RETRY')}
    >
      <AdminAccountsExpensesPage view={view} />
    </AdminErrorBoundary>
  );
}
