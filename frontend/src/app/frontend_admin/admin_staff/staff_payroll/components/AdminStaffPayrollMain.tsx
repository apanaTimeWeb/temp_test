'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminStaffPayrollPage inside a section-level Error Boundary.

import { AdminStaffPayrollPage } from '@/app/frontend_admin/admin_staff/staff_payroll/components/AdminStaffPayrollPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminStaffPayrollMain() {
  const t = useTranslations('ADMIN_STAFF_PAYROLL');
  return (
    <AdminErrorBoundary
      title={t('ERR_TITLE')}
      description={t('ERR_DESC')}
      retryLabel={t('ERR_RETRY')}
    >
      <AdminStaffPayrollPage />
    </AdminErrorBoundary>
  );
}
