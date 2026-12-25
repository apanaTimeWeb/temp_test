'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminShiftsShiftGapPage inside a section-level Error Boundary.

import { AdminShiftsShiftGapPage } from '@/app/frontend_admin/admin_shifts/shifts_gap/components/AdminShiftsGapShiftGapPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminShiftsGapMain() {
  const t = useTranslations('ADMIN_SHIFTS_GAP');
  return (
    <AdminErrorBoundary
      title={t('errorTitle')}
      description={t('errorDescription')}
      retryLabel={t('retry')}
    >
      <AdminShiftsShiftGapPage />
    </AdminErrorBoundary>
  );
}
