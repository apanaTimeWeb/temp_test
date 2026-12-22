'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminFinancePaymentsPage inside a section-level Error Boundary.

import { AdminFinancePaymentsPage } from '@/app/frontend_admin/admin_finance/finance_payments/components/AdminFinancePaymentsPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminFinancePaymentsMain() {
  const t = useTranslations('ADMIN_FINANCE_ERRORS');
  return (
    <AdminErrorBoundary
      title={t('TITLE')}
      description={t('DESCRIPTION')}
      retryLabel={t('RETRY')}
    >
      <AdminFinancePaymentsPage />
    </AdminErrorBoundary>
  );
}
