'use client';
// RESPONSIBILITY: Trigger button mounting the Create Attendance / Roster / Leave modal cleanly inside AdminStaffAttendancePage.

import { AdminStaffAttendanceCreateModal } from '@/app/frontend_admin/admin_staff/staff_attendance/components/AdminStaffAttendanceCreateModal';
import { Plus } from 'lucide-react';
import { useState } from 'react';

export function AdminStaffAttendanceCreateButton({ onSuccess }: { onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover cursor-pointer">
        <Plus size={14} aria-hidden="true" /><span>New Entry</span>
      </button>
      <AdminStaffAttendanceCreateModal isOpen={open} onClose={() => setOpen(false)} onSuccess={onSuccess} />
    </>
  );
}
export default AdminStaffAttendanceCreateButton;
