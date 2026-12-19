'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminShiftsManagementPage inside a section-level Error Boundary.

import { AdminShiftsManagementPage } from '@/app/frontend_admin/admin_shifts/shifts_management/components/AdminShiftsManagementPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminShiftsManagementMain() {
  const t = useTranslations('ADMIN_SHIFTS');
  return (
    <AdminErrorBoundary
      title={t('errorTitle')}
      description={t('errorDescription')}
      retryLabel={t('retry')}
    >
      <AdminShiftsManagementPage />
    </AdminErrorBoundary>
  );
}
