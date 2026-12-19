'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminFinanceRefundsPage inside a section-level Error Boundary.

import { AdminFinanceRefundsPage } from '@/app/frontend_admin/admin_finance/finance_refunds/components/AdminFinanceRefundsPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminFinanceRefundsMain() {
  const t = useTranslations('ADMIN_FINANCE_ERRORS');
  return (
    <AdminErrorBoundary
      title={t('TITLE')}
      description={t('DESCRIPTION')}
      retryLabel={t('RETRY')}
    >
      <AdminFinanceRefundsPage />
    </AdminErrorBoundary>
  );
}
