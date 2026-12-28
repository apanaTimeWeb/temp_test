'use client';
// RESPONSIBILITY: RHF + Zod modal for editing allowances, deductions, advance recovery, and gross salary on PENDING payroll entries.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Save, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { z } from 'zod';

import { updateAdminStaffPayroll } from '@/app/frontend_admin/admin_staff/staff_payroll/api/admin_staff_payroll.api';
import type { StaffSalaryRecord } from '@/app/frontend_admin/admin_staff/staff_payroll/schemas/AdminStaffPayrollSchema';
import { formatAdminStaffPayrollCurrency } from '@/app/frontend_admin/admin_staff/staff_payroll/utils/formatAdminStaffPayrollCurrency';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { createIdempotencyKey } from '@/lib/api';
import { toast } from '@/lib/toast';

const DECIMAL_RE = /^\d+(?:\.\d{1,2})?$/;

const EditPayrollSchema = z.object({
  grossAmount: z.string().trim().regex(DECIMAL_RE, 'Enter a valid non-negative amount (max 2 decimals).'),
  allowances: z.string().trim().regex(DECIMAL_RE, 'Enter a valid non-negative amount (max 2 decimals).'),
  deductions: z.string().trim().regex(DECIMAL_RE, 'Enter a valid non-negative amount (max 2 decimals).'),
  advance: z.string().trim().regex(DECIMAL_RE, 'Enter a valid non-negative amount (max 2 decimals).'),
});

type EditPayrollFormValues = z.infer<typeof EditPayrollSchema>;

function toMinorUnits(decimal: string): bigint {
  const clean = decimal.trim();
  if (!DECIMAL_RE.test(clean)) return 0n;
  const [whole = '0', frac = ''] = clean.split('.');
  return BigInt(whole) * 100n + BigInt(frac.padEnd(2, '0'));
}

interface AdminStaffPayrollEditModalProps {
  record: StaffSalaryRecord | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function AdminStaffPayrollEditModal({ record, onClose, onSuccess }: AdminStaffPayrollEditModalProps) {
  const t = useTranslations('ADMIN_STAFF_PAYROLL');
  const tOr = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  const [rootError, setRootError] = useState<string | null>(null);
  const keyRef = useRef<{ sig: string; key: string } | null>(null);

  const form = useForm<EditPayrollFormValues>({
    resolver: zodResolver(EditPayrollSchema),
    defaultValues: { grossAmount: '0', allowances: '0', deductions: '0', advance: '0' },
  });

  useEffect(() => {
    if (!record) return;
    form.reset({
      grossAmount: String(record.baseSalary),
      allowances: String(record.allowances),
      deductions: String(record.deductions),
      advance: String(record.advanceSalaryDeduction ?? 0),
    });
    setRootError(null);
    keyRef.current = null;
  }, [record, form]);

  const watched = form.watch();
  const netPreviewMinor = useMemo(() => {
    return toMinorUnits(watched.grossAmount || '0')
      + toMinorUnits(watched.allowances || '0')
      - toMinorUnits(watched.deductions || '0')
      - toMinorUnits(watched.advance || '0');
  }, [watched.grossAmount, watched.allowances, watched.deductions, watched.advance]);

  if (!record) return null;

  const onSubmit = form.handleSubmit(async (values) => {
    const grossMinor = toMinorUnits(values.grossAmount);
    const allowancesMinor = toMinorUnits(values.allowances);
    const deductionsMinor = toMinorUnits(values.deductions);
    const advanceMinor = toMinorUnits(values.advance);
    if (grossMinor + allowancesMinor - deductionsMinor - advanceMinor < 0n) {
      setRootError(tOr('EDIT_NEGATIVE_NET_ERROR', 'Net payable salary cannot be negative.'));
      return;
    }
    setRootError(null);
    const body = {
      grossAmountMinor: grossMinor.toString(),
      allowancesMinor: allowancesMinor.toString(),
      deductionsMinor: deductionsMinor.toString(),
      advanceSalaryDeductionMinor: advanceMinor.toString(),
    };
    const sig = `${record.id}:${JSON.stringify(body)}`;
    if (keyRef.current?.sig !== sig) keyRef.current = { sig, key: createIdempotencyKey() };
    const res = await updateAdminStaffPayroll(record.id, body, keyRef.current.key);
    if (!res.success) {
      const msg = res.message || tOr('TOAST_EDIT_ERROR', 'Failed to update payroll entry.');
      setRootError(msg);
      toast.error(msg, { id: 'admin-staff-payroll-edit-error' });
      return;
    }
    keyRef.current = null;
    toast.success(tOr('TOAST_EDIT_SUCCESS', 'Payroll entry updated.'), { id: 'admin-staff-payroll-edit-success' });
    onSuccess();
    onClose();
  });

  const inputCls = 'mt-1 min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 font-mono text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';

  return (
    <Dialog open={Boolean(record)} onOpenChange={(open) => { if (!open && !form.formState.isSubmitting) onClose(); }}>
      <DialogContent className="w-full max-w-lg rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog">
        <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
          <div>
            <DialogTitle className="text-base font-bold text-text-primary">{tOr('EDIT_MODAL_TITLE', 'Edit Pending Payroll')}</DialogTitle>
            <p className="mt-0.5 text-xs text-text-secondary">{record.staffName} · {record.month}</p>
          </div>
          <button
            type="button"
            disabled={form.formState.isSubmitting}
            onClick={onClose}
            aria-label={tOr('BTN_CLOSE', 'Close')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-4 space-y-4" noValidate>
          {rootError && <p role="alert" className="rounded-xl border border-danger bg-danger-bg p-3 text-xs font-semibold text-danger-text">{rootError}</p>}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-payroll-gross" className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('COL_BASE_SALARY')}</label>
              <input id="edit-payroll-gross" type="text" inputMode="decimal" className={inputCls} {...form.register('grossAmount')} />
              {form.formState.errors.grossAmount && <p role="alert" className="mt-1 text-xs text-danger-text">{form.formState.errors.grossAmount.message}</p>}
            </div>
            <div>
              <label htmlFor="edit-payroll-allowances" className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('COL_ALLOWANCES')}</label>
              <input id="edit-payroll-allowances" type="text" inputMode="decimal" className={inputCls} {...form.register('allowances')} />
              {form.formState.errors.allowances && <p role="alert" className="mt-1 text-xs text-danger-text">{form.formState.errors.allowances.message}</p>}
            </div>
            <div>
              <label htmlFor="edit-payroll-deductions" className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('COL_DEDUCTIONS')}</label>
              <input id="edit-payroll-deductions" type="text" inputMode="decimal" className={inputCls} {...form.register('deductions')} />
              {form.formState.errors.deductions && <p role="alert" className="mt-1 text-xs text-danger-text">{form.formState.errors.deductions.message}</p>}
            </div>
            <div>
              <label htmlFor="edit-payroll-advance" className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{tOr('EDIT_ADVANCE_LABEL', 'Advance Recovery')}</label>
              <input id="edit-payroll-advance" type="text" inputMode="decimal" className={inputCls} {...form.register('advance')} />
              {form.formState.errors.advance && <p role="alert" className="mt-1 text-xs text-danger-text">{form.formState.errors.advance.message}</p>}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border bg-surface-highlight px-4 py-3 text-xs">
            <span className="font-semibold uppercase tracking-wider text-text-secondary">{t('COL_NET_PAYABLE')}</span>
            <span className={`font-mono text-sm font-bold ${netPreviewMinor < 0n ? 'text-danger-text' : 'text-success-text'}`}>
              {formatAdminStaffPayrollCurrency(Number(netPreviewMinor) / 100, 2, undefined, record?.currency)}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <button type="button" disabled={form.formState.isSubmitting} onClick={onClose} className="min-h-11 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover cursor-pointer">
              {t('BTN_CANCEL')}
            </button>
            <button type="submit" disabled={form.formState.isSubmitting} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50 cursor-pointer">
              {form.formState.isSubmitting ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : <Save size={14} aria-hidden="true" />}
              <span>{tOr('BTN_SAVE_EDIT', 'Save Changes')}</span>
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export default AdminStaffPayrollEditModal;
