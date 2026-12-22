'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminFinanceAutoSuspendPage inside a section-level Error Boundary.

import { AdminFinanceAutoSuspendPage } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/components/AdminFinanceAutoSuspendPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminFinanceAutoSuspendMain() {
  const t = useTranslations('ADMIN_FINANCE_ERRORS');
  return (
    <AdminErrorBoundary
      title={t('TITLE')}
      description={t('DESCRIPTION')}
      retryLabel={t('RETRY')}
    >
      <AdminFinanceAutoSuspendPage />
    </AdminErrorBoundary>
  );
}
