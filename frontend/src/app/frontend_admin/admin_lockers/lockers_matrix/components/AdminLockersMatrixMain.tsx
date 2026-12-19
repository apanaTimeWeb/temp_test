'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminLockersLockerMatrixPage inside a section-level Error Boundary.

import { AdminLockersLockerMatrixPage } from '@/app/frontend_admin/admin_lockers/lockers_matrix/components/AdminLockersMatrixLockerMatrixPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminLockersMatrixMain() {
  const t = useTranslations('ADMIN_LOCKERS');
  return (
    <AdminErrorBoundary
      title={t('errorTitle')}
      description={t('errorDescription')}
      retryLabel={t('retry')}
    >
      <AdminLockersLockerMatrixPage />
    </AdminErrorBoundary>
  );
}
