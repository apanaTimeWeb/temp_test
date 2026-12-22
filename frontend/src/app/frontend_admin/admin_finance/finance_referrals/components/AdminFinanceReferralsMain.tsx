'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminFinanceReferralsPage inside a section-level Error Boundary.

import { AdminFinanceReferralsPage } from '@/app/frontend_admin/admin_finance/finance_referrals/components/AdminFinanceReferralsPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminFinanceReferralsMain() {
  const t = useTranslations('ADMIN_FINANCE_ERRORS');
  return (
    <AdminErrorBoundary
      title={t('TITLE')}
      description={t('DESCRIPTION')}
      retryLabel={t('RETRY')}
    >
      <AdminFinanceReferralsPage />
    </AdminErrorBoundary>
  );
}
