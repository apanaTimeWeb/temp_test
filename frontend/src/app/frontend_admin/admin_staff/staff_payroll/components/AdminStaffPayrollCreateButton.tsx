'use client';
// RESPONSIBILITY: Trigger button mounting the Create Payroll modal cleanly inside AdminStaffPayrollPage.

import { AdminStaffPayrollCreateModal } from '@/app/frontend_admin/admin_staff/staff_payroll/components/AdminStaffPayrollCreateModal';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

export function AdminStaffPayrollCreateButton({ onSuccess }: { onSuccess: () => void }) {
  const t = useTranslations('ADMIN_STAFF_PAYROLL');
  const [open, setOpen] = useState(false);
  const label = typeof t.has === 'function' && t.has('BTN_CREATE_PAYROLL' as Parameters<typeof t.has>[0])
    ? t('BTN_CREATE_PAYROLL' as Parameters<typeof t>[0])
    : 'Create Payroll';
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover cursor-pointer">
        <Plus size={14} aria-hidden="true" /><span>{label}</span>
      </button>
      <AdminStaffPayrollCreateModal isOpen={open} onClose={() => setOpen(false)} onSuccess={onSuccess} />
    </>
  );
}
export default AdminStaffPayrollCreateButton;
