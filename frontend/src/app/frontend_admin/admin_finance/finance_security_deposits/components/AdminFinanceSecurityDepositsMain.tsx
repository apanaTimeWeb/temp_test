'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminFinanceSecurityDepositsPage inside a section-level Error Boundary.

import { AdminFinanceSecurityDepositsPage } from '@/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminFinanceSecurityDepositsMain() {
  const t = useTranslations('ADMIN_FINANCE_ERRORS');
  return (
    <AdminErrorBoundary
      title={t('TITLE')}
      description={t('DESCRIPTION')}
      retryLabel={t('RETRY')}
    >
      <AdminFinanceSecurityDepositsPage />
    </AdminErrorBoundary>
  );
}
