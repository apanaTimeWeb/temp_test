import AdminShiftsGapMain from '@/app/frontend_admin/admin_shifts/shifts_gap/components/AdminShiftsGapMain';
import { Suspense } from 'react';

export default function AdminShiftsGapRoute() {
  return (
    <Suspense fallback={<div role="status" className="p-6 text-sm text-text-secondary">Loading shift gap analytics...</div>}>
      <AdminShiftsGapMain />
    </Suspense>
  );
}
