'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminSeatsManagementPage inside a section-level Error Boundary.

import { AdminSeatsManagementPage } from '@/app/frontend_admin/admin_seats/seats_management/components/AdminSeatsManagementPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminSeatsManagementMain() {
  const t = useTranslations('ADMIN_SEATS');
  return (
    <AdminErrorBoundary
      title={t('errorTitle')}
      description={t('errorDescription')}
      retryLabel={t('retry')}
    >
      <AdminSeatsManagementPage />
    </AdminErrorBoundary>
  );
}
