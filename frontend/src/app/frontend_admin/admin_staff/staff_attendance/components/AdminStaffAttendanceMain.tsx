'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminStaffAttendancePage inside a section-level Error Boundary.

import { AdminStaffAttendancePage } from '@/app/frontend_admin/admin_staff/staff_attendance/components/AdminStaffAttendancePage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminStaffAttendanceMain() {
  const t = useTranslations('ADMIN_STAFF_ATTENDANCE');
  return (
    <AdminErrorBoundary
      title={t('ERR_TITLE')}
      description={t('ERR_DESC')}
      retryLabel={t('ERR_RETRY')}
    >
      <AdminStaffAttendancePage />
    </AdminErrorBoundary>
  );
}
