'use client';
// RESPONSIBILITY: Owner-local modal to create a monthly staff payroll record via POST /api/v1/admin/staff_payroll.

import { createAdminStaffPayroll } from '@/app/frontend_admin/admin_staff/staff_payroll/api/admin_staff_payroll.api';
import {
  resolveAdminStaffPayrollErrorMessage,
  toPayrollApiError,
} from '@/app/frontend_admin/admin_staff/staff_payroll/utils/resolveAdminStaffPayrollErrorMessage';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogHeader from '@/app/frontend_admin/components/ui/dialog/DialogHeader';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { createIdempotencyKey } from '@/lib/api';
import { toast } from '@/lib/toast';
import { useEffect, useRef, useState } from 'react';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

function toMinorStr(val: string): string | null {
  const trimmed = val.trim();
  if (!trimmed) return '0';
  if (!/^\d+(?:\.\d{1,2})?$/.test(trimmed)) return null;
  const [w = '0', f = ''] = trimmed.split('.');
  return (BigInt(w) * 100n + BigInt(f.padEnd(2, '0'))).toString();
}

function toLocalCalendarMonth(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function AdminStaffPayrollCreateModal({ isOpen, onClose, onSuccess }: { isOpen: boolean; onClose: () => void; onSuccess: () => void }) {
  const { selectedBranchId, branches: rawBranches } = useAdminBranch();
  const branches = Array.isArray(rawBranches) ? rawBranches : [];
  const defaultBranch = selectedBranchId && selectedBranchId.toUpperCase() !== 'ALL' ? selectedBranchId : (branches[0]?.id ?? '');
  const [branchId, setBranchId] = useState(defaultBranch);
  const [staffId, setStaffId] = useState('');
  const [payrollMonth, setPayrollMonth] = useState(() => toLocalCalendarMonth());
  const [baseSalary, setBaseSalary] = useState('');
  const [allowances, setAllowances] = useState('0');
  const [deductions, setDeductions] = useState('0');
  const [advance, setAdvance] = useState('0');
  const [currency, setCurrency] = useState('INR');
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const keyRef = useRef<string | null>(null);
  useEffect(() => { if (!isOpen) setError(null); else if (defaultBranch) setBranchId(defaultBranch); }, [isOpen, defaultBranch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const activeBranch = (branchId || defaultBranch).trim();
    if (!UUID_RE.test(activeBranch)) { setError('Select a valid branch.'); return; }
    if (!UUID_RE.test(staffId.trim())) { setError('Enter a valid staff UUID.'); return; }
    if (!MONTH_RE.test(payrollMonth.trim())) { setError('Payroll month must be YYYY-MM.'); return; }
    const baseMinor = toMinorStr(baseSalary);
    const allowMinor = toMinorStr(allowances);
    const dedMinor = toMinorStr(deductions);
    const advMinor = toMinorStr(advance);
    if (!baseMinor || BigInt(baseMinor) <= 0n || !allowMinor || !dedMinor || !advMinor) {
      setError('Enter valid non-negative salary amounts (max 2 decimals).');
      return;
    }
    setIsPending(true);
    try {
      keyRef.current ??= createIdempotencyKey();
      const grossMinor = (BigInt(baseMinor) + BigInt(allowMinor)).toString();
      const res = await createAdminStaffPayroll({
        branchId: activeBranch,
        staffId: staffId.trim(),
        payrollMonth: payrollMonth.trim(),
        baseSalaryMinor: baseMinor,
        grossAmountMinor: grossMinor,
        allowancesMinor: allowMinor,
        deductionsMinor: dedMinor,
        advanceSalaryDeductionMinor: advMinor,
        currency: currency.trim().toUpperCase() || 'INR',
      }, keyRef.current);
      if (!res.success) { setError(resolveAdminStaffPayrollErrorMessage(toPayrollApiError(res, 'Failed to create payroll.'))); return; }
      keyRef.current = null;
      setStaffId(''); setBaseSalary(''); setAllowances('0'); setDeductions('0'); setAdvance('0');
      toast.success('Payroll record created.', { id: 'admin-staff-payroll-create' });
      onSuccess();
      onClose();
    } catch (err) {
      setError(resolveAdminStaffPayrollErrorMessage(err));
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => { if (!o && !isPending) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Create Payroll Record</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          {error ? <p role="alert" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text">{error}</p> : null}
          <div>
            <label htmlFor="payroll-branch" className="block text-xs font-semibold text-text-secondary">Branch *</label>
            <select id="payroll-branch" value={branchId || defaultBranch} onChange={(e) => setBranchId(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary">
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label htmlFor="payroll-staff-id" className="block text-xs font-semibold text-text-secondary">Staff UUID *</label><input id="payroll-staff-id" type="text" required value={staffId} onChange={(e) => setStaffId(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary font-mono" /></div>
            <div><label htmlFor="payroll-month" className="block text-xs font-semibold text-text-secondary">Month (YYYY-MM) *</label><input id="payroll-month" type="month" required value={payrollMonth} onChange={(e) => setPayrollMonth(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="payroll-base" className="block text-xs font-semibold text-text-secondary">Base Salary *</label><input id="payroll-base" type="number" step="0.01" min="0.01" required value={baseSalary} onChange={(e) => setBaseSalary(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary" /></div>
            <div><label htmlFor="payroll-allow" className="block text-xs font-semibold text-text-secondary">Allowances</label><input id="payroll-allow" type="number" step="0.01" min="0" value={allowances} onChange={(e) => setAllowances(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary" /></div>
            <div><label htmlFor="payroll-ded" className="block text-xs font-semibold text-text-secondary">Deductions</label><input id="payroll-ded" type="number" step="0.01" min="0" value={deductions} onChange={(e) => setDeductions(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary" /></div>
            <div><label htmlFor="payroll-adv" className="block text-xs font-semibold text-text-secondary">Advance Deduction</label><input id="payroll-adv" type="number" step="0.01" min="0" value={advance} onChange={(e) => setAdvance(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary" /></div>
          </div>
          <div><label htmlFor="payroll-ccy" className="block text-xs font-semibold text-text-secondary">Currency</label><input id="payroll-ccy" type="text" maxLength={3} value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} className="mt-1 min-h-11 w-24 rounded-md border border-border bg-input px-3 text-sm text-text-primary uppercase" /></div>
          <DialogFooter className="gap-2 pt-2">
            <button type="button" disabled={isPending} onClick={onClose} className="min-h-11 rounded-md border border-border px-4 text-xs font-semibold text-text-primary hover:bg-surface-hover">Cancel</button>
            <button type="submit" disabled={isPending} className="min-h-11 rounded-md bg-primary px-4 text-xs font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50">{isPending ? 'Saving...' : 'Create Payroll'}</button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export default AdminStaffPayrollCreateModal;
