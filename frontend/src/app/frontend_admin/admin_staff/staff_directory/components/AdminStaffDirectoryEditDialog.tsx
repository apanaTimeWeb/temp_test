'use client';

// RESPONSIBILITY: Edit modal for existing staff profile, salary (minor units), and masked bank details via PATCH /api/v1/admin/staff_users/:id.
import type { AdminStaffDirectoryManager } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';

export interface AdminStaffDirectoryEditPayload {
  name: string;
  phone: string;
  roleLabel?: string;
  baseSalaryMinor?: string;
  bankDetails?: { bankName?: string; accountNoMasked?: string; ifsc?: string };
}

interface AdminStaffDirectoryEditDialogProps {
  manager: AdminStaffDirectoryManager | null;
  isSaving: boolean;
  onClose: () => void;
  onSave: (managerId: string, payload: AdminStaffDirectoryEditPayload) => Promise<boolean>;
}

const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const SALARY_RE = /^\d{1,18}$/;
const ACCOUNT_MASKED_RE = /^(?:[X*]{2,28}[A-Za-z0-9]{2,6}|[A-Za-z0-9]{1,4})$/;
const PRIVILEGED_ROLE_RE = /^(super\s*admin|admin|library\s*owner|owner|platform\s*admin)$/i;

export function AdminStaffDirectoryEditDialog({
  manager,
  isSaving,
  onClose,
  onSave,
}: AdminStaffDirectoryEditDialogProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [roleLabel, setRoleLabel] = useState('');
  const [baseSalaryMinor, setBaseSalaryMinor] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNoMasked, setAccountNoMasked] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!manager) return;
    setName(manager.name ?? '');
    setPhone(manager.phone ?? '');
    setRoleLabel(manager.role ?? '');
    setBaseSalaryMinor(manager.baseSalaryMinor ?? '');
    setBankName(manager.bankDetails?.bankName ?? '');
    setAccountNoMasked(manager.bankDetails?.accountNoMasked ?? '');
    setIfsc(manager.bankDetails?.ifsc ?? '');
    setError(null);
  }, [manager]);

  if (!manager) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanRole = roleLabel.trim();
    const cleanSalary = baseSalaryMinor.trim();
    const cleanBankName = bankName.trim();
    const cleanAccount = accountNoMasked.trim();
    const cleanIfsc = ifsc.trim().toUpperCase();

    if (!cleanName || cleanName.length > 120) {
      setError('Enter a valid name (1 to 120 characters).');
      return;
    }
    const phoneDigits = cleanPhone.replace(/\D/g, '');
    if (phoneDigits.length < 8 || phoneDigits.length > 15 || cleanPhone.length > 32) {
      setError('Enter a valid phone number (8 to 15 digits).');
      return;
    }
    if (cleanRole && PRIVILEGED_ROLE_RE.test(cleanRole)) {
      setError('Role label cannot grant Admin or Owner privileges.');
      return;
    }
    if (cleanSalary && !SALARY_RE.test(cleanSalary)) {
      setError('Base salary (minor units) must contain digits only.');
      return;
    }
    if (cleanAccount && !ACCOUNT_MASKED_RE.test(cleanAccount)) {
      setError('Enter a masked account number (e.g. XXXX1234).');
      return;
    }
    if (cleanIfsc && !IFSC_RE.test(cleanIfsc)) {
      setError('Enter a valid 11-character IFSC code (e.g. HDFC0001234).');
      return;
    }

    setError(null);
    const bankDetails = {
      ...(cleanBankName ? { bankName: cleanBankName } : {}),
      ...(cleanAccount ? { accountNoMasked: cleanAccount } : {}),
      ...(cleanIfsc ? { ifsc: cleanIfsc } : {}),
    };
    const ok = await onSave(manager.id, {
      name: cleanName,
      phone: cleanPhone,
      ...(cleanRole ? { roleLabel: cleanRole } : {}),
      ...(cleanSalary ? { baseSalaryMinor: cleanSalary } : {}),
      ...(Object.keys(bankDetails).length > 0 ? { bankDetails } : {}),
    });
    if (ok) onClose();
  };

  return (
    <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen && !isSaving) onClose(); }}>
      <DialogContent className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog">
        <DialogTitle className="flex items-center gap-2 text-lg font-bold text-text-primary">
          <Pencil size={18} className="text-primary-text" aria-hidden="true" />
          Edit Staff Profile — {manager.name}
        </DialogTitle>
        <DialogDescription className="mt-1 text-xs text-text-secondary">
          Update staff name, phone, role label, monthly base salary (paise/minor units), and masked bank details.
        </DialogDescription>

        <form onSubmit={(e) => { void handleSubmit(e); }} noValidate className="mt-4 space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="admin-staff-edit-name" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">Full Name *</label>
              <input id="admin-staff-edit-name" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus" />
            </div>
            <div className="space-y-1">
              <label htmlFor="admin-staff-edit-phone" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">Phone *</label>
              <input id="admin-staff-edit-phone" maxLength={32} value={phone} onChange={(e) => setPhone(e.target.value)} className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="admin-staff-edit-role" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">Role Label</label>
              <input id="admin-staff-edit-role" maxLength={40} value={roleLabel} onChange={(e) => setRoleLabel(e.target.value)} placeholder="e.g. Branch Manager" className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus" />
            </div>
            <div className="space-y-1">
              <label htmlFor="admin-staff-edit-salary" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">Base Salary (paise)</label>
              <input id="admin-staff-edit-salary" maxLength={18} value={baseSalaryMinor} onChange={(e) => setBaseSalaryMinor(e.target.value.replace(/\D/g, ''))} placeholder="e.g. 1500000 for ₹15,000" className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 font-mono text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 border-t border-border pt-3">
            <div className="space-y-1">
              <label htmlFor="admin-staff-edit-bank-name" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">Bank Name</label>
              <input id="admin-staff-edit-bank-name" maxLength={80} value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="HDFC Bank" className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus" />
            </div>
            <div className="space-y-1">
              <label htmlFor="admin-staff-edit-account" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">Masked Account</label>
              <input id="admin-staff-edit-account" maxLength={32} value={accountNoMasked} onChange={(e) => setAccountNoMasked(e.target.value)} placeholder="XXXX1234" className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 font-mono text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus" />
            </div>
            <div className="space-y-1">
              <label htmlFor="admin-staff-edit-ifsc" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">IFSC Code</label>
              <input id="admin-staff-edit-ifsc" maxLength={11} value={ifsc} onChange={(e) => setIfsc(e.target.value.toUpperCase())} placeholder="HDFC0001234" className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 font-mono text-sm uppercase text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus" />
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-medium text-danger-text">{error}</p>
          )}

          <DialogFooter className="flex justify-end gap-2.5 pt-2">
            <button type="button" disabled={isSaving} onClick={onClose} className="min-h-11 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50">
              Cancel
            </button>
            <button type="submit" disabled={isSaving} data-testid="admin-staff-edit-save-btn" className="min-h-11 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50">
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
