'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminSeatsMatrixPage inside a section-level Error Boundary.

import AdminSeatMatrixSeatMatrixPage from '@/app/frontend_admin/admin_seats/seats_matrix/components/AdminSeatsMatrixPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminSeatsMatrixMain() {
  const t = useTranslations('ADMIN_SEAT_MATRIX');
  return (
    <AdminErrorBoundary
      title={t('errorTitle')}
      description={t('errorDescription')}
      retryLabel={t('retry')}
    >
      <AdminSeatMatrixSeatMatrixPage />
    </AdminErrorBoundary>
  );
}
