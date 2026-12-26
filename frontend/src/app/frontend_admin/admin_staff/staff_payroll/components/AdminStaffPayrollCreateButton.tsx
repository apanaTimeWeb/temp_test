'use client';
// RESPONSIBILITY: Trigger button mounting the Create Payroll modal cleanly inside AdminStaffPayrollPage.

import { AdminStaffPayrollCreateModal } from '@/app/frontend_admin/admin_staff/staff_payroll/components/AdminStaffPayrollCreateModal';
import { Plus } from 'lucide-react';
import { useState } from 'react';

export function AdminStaffPayrollCreateButton({ onSuccess }: { onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover cursor-pointer">
        <Plus size={14} aria-hidden="true" /><span>Create Payroll</span>
      </button>
      <AdminStaffPayrollCreateModal isOpen={open} onClose={() => setOpen(false)} onSuccess={onSuccess} />
    </>
  );
}
export default AdminStaffPayrollCreateButton;
