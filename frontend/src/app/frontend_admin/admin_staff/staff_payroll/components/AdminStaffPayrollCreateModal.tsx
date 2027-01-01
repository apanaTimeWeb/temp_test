'use client';
// RESPONSIBILITY: Owner-local RHF+Zod modal to create a monthly staff payroll record using live module-owned staff options.

import {
  createAdminStaffPayroll,
  fetchAdminStaffPayrollStaffOptions,
  type AdminStaffPayrollStaffOption,
} from '@/app/frontend_admin/admin_staff/staff_payroll/api/admin_staff_payroll.api';
import { ADMIN_STAFF_PAYROLL_QUERY_KEYS } from '@/app/frontend_admin/admin_staff/staff_payroll/api/admin_staff_payroll.query_keys';
import {
  CreatePayrollInputSchema,
  type CreatePayrollInput,
} from '@/app/frontend_admin/admin_staff/staff_payroll/schemas/AdminStaffPayrollSchema';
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
import { CORE_CURRENCY_OPTIONS, hasCoreCurrencyOption } from '@/lib/currency_options';
import { toast } from '@/lib/toast';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getMinorDecimals(currency?: string | null): number {
  const c = (currency ?? 'INR').trim().toUpperCase();
  if (['JPY', 'KRW', 'VND', 'CLP', 'IDR', 'ISK', 'PYG', 'UGX'].includes(c)) return 0;
  if (['BHD', 'JOD', 'KWD', 'OMR', 'TND'].includes(c)) return 3;
  return 2;
}

function toMinorStr(val: string, currency = 'INR'): string {
  const trimmed = val.trim();
  if (!trimmed) return '0';
  const decimals = getMinorDecimals(currency);
  const scale = 10n ** BigInt(decimals);
  const [w = '0', f = ''] = trimmed.split('.');
  const fracPart = decimals === 0 ? 0n : BigInt(f.slice(0, decimals).padEnd(decimals, '0'));
  return (BigInt(w) * scale + fracPart).toString();
}

function minorToDecimalInput(minorStr: string | null | undefined, currency = 'INR'): string {
  if (!minorStr || !/^\d+$/.test(minorStr.trim())) return '';
  const minor = BigInt(minorStr.trim());
  if (minor <= 0n) return '';
  const decimals = getMinorDecimals(currency);
  if (decimals === 0) return minor.toString();
  const scale = 10n ** BigInt(decimals);
  const whole = minor / scale;
  const frac = minor % scale;
  return frac === 0n ? whole.toString() : `${whole.toString()}.${frac.toString().padStart(decimals, '0')}`;
}

function toLocalCalendarMonth(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function AdminStaffPayrollCreateModal({ isOpen, onClose, onSuccess }: { isOpen: boolean; onClose: () => void; onSuccess: () => void }) {
  const t = useTranslations('ADMIN_STAFF_PAYROLL');
  const tOr = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  const { selectedBranchId, branches: rawBranches } = useAdminBranch();
  const branches = Array.isArray(rawBranches) ? rawBranches : [];
  const defaultBranch = selectedBranchId && selectedBranchId.toUpperCase() !== 'ALL' ? selectedBranchId : (branches[0]?.id ?? '');
  const [staffSearch, setStaffSearch] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const keyRef = useRef<{ sig: string; key: string } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreatePayrollInput>({
    resolver: zodResolver(CreatePayrollInputSchema),
    defaultValues: {
      branchId: defaultBranch,
      staffId: '',
      payrollMonth: toLocalCalendarMonth(),
      baseSalary: '',
      allowances: '0',
      deductions: '0',
      advance: '0',
      currency: 'INR',
    },
  });

  const activeBranch = (watch('branchId') || defaultBranch).trim();
  const watchedCurrency = (watch('currency') ?? '').trim().toUpperCase();

  useEffect(() => {
    if (!isOpen) {
      setSubmitError(null);
      setStaffSearch('');
      keyRef.current = null;
      return;
    }
    if (defaultBranch) setValue('branchId', defaultBranch, { shouldValidate: false });
  }, [isOpen, defaultBranch, setValue]);

  const staffQuery = useQuery<AdminStaffPayrollStaffOption[]>({
    queryKey: ADMIN_STAFF_PAYROLL_QUERY_KEYS.staffOptions(activeBranch),
    enabled: isOpen && UUID_RE.test(activeBranch),
    queryFn: async () => {
      const res = await fetchAdminStaffPayrollStaffOptions(activeBranch);
      if (!res.success || !Array.isArray(res.data)) {
        throw new Error(res.success ? 'Failed to load staff options' : (res.error || 'Failed to load staff options'));
      }
      return res.data;
    },
  });

  const staffOptions = useMemo(() => staffQuery.data ?? [], [staffQuery.data]);
  const filteredStaff = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    if (!q) return staffOptions;
    return staffOptions.filter((s) => s.name.toLowerCase().includes(q) || (s.staffCode ?? '').toLowerCase().includes(q) || (s.roleLabel ?? '').toLowerCase().includes(q));
  }, [staffOptions, staffSearch]);

  const handleBranchChange = (nextBranch: string) => {
    setValue('branchId', nextBranch, { shouldValidate: true });
    setValue('staffId', '', { shouldValidate: false });
    setStaffSearch('');
    keyRef.current = null;
  };

  const handleStaffChange = (nextStaffId: string) => {
    setValue('staffId', nextStaffId, { shouldValidate: true });
    const picked = staffOptions.find((s) => s.id === nextStaffId);
    if (picked) {
      const prefill = minorToDecimalInput(picked.baseSalaryMinor, picked.currency);
      if (prefill) setValue('baseSalary', prefill, { shouldValidate: true });
      if (picked.currency && /^[A-Za-z]{3}$/.test(picked.currency)) {
        setValue('currency', picked.currency.toUpperCase(), { shouldValidate: true });
      }
    }
  };

  const onSubmit = async (values: CreatePayrollInput) => {
    setSubmitError(null);
    try {
      const currency = values.currency.trim().toUpperCase();
      const baseMinor = toMinorStr(values.baseSalary, currency);
      const allowMinor = toMinorStr(values.allowances, currency);
      const dedMinor = toMinorStr(values.deductions, currency);
      const advMinor = toMinorStr(values.advance, currency);
      const grossMinor = (BigInt(baseMinor) + BigInt(allowMinor)).toString();
      const sig = JSON.stringify({ b: values.branchId.trim(), s: values.staffId.trim(), m: values.payrollMonth.trim(), baseMinor, allowMinor, dedMinor, advMinor, currency });
      if (keyRef.current?.sig !== sig) keyRef.current = { sig, key: createIdempotencyKey() };
      const res = await createAdminStaffPayroll({
        branchId: values.branchId.trim(),
        staffId: values.staffId.trim(),
        payrollMonth: values.payrollMonth.trim(),
        baseSalaryMinor: baseMinor,
        grossAmountMinor: grossMinor,
        allowancesMinor: allowMinor,
        deductionsMinor: dedMinor,
        advanceSalaryDeductionMinor: advMinor,
        currency: values.currency.trim().toUpperCase(),
      }, keyRef.current.key);
      if (!res.success) {
        setSubmitError(resolveAdminStaffPayrollErrorMessage(toPayrollApiError(res, 'Failed to create payroll.')));
        return;
      }
      keyRef.current = null;
      reset({ branchId: defaultBranch, staffId: '', payrollMonth: toLocalCalendarMonth(), baseSalary: '', allowances: '0', deductions: '0', advance: '0', currency: 'INR' });
      setStaffSearch('');
      toast.success('Payroll record created.', { id: 'admin-staff-payroll-create' });
      onSuccess();
      onClose();
    } catch (err) {
      setSubmitError(resolveAdminStaffPayrollErrorMessage(err));
    }
  };

  const staffField = register('staffId');
  const branchField = register('branchId');

  return (
    <Dialog open={isOpen} onOpenChange={(o) => { if (!o && !isSubmitting) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Create Payroll Record</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3">
          {submitError ? <p role="alert" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text">{submitError}</p> : null}
          <div>
            <label htmlFor="payroll-branch" className="block text-xs font-semibold text-text-secondary">Branch *</label>
            <select
              id="payroll-branch"
              aria-invalid={Boolean(errors.branchId)}
              aria-describedby={errors.branchId ? 'payroll-branch-err' : undefined}
              name={branchField.name}
              ref={branchField.ref}
              onBlur={branchField.onBlur}
              onChange={(e) => handleBranchChange(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary"
            >
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            {errors.branchId ? <p id="payroll-branch-err" role="alert" className="mt-1 text-xs text-danger-text">{errors.branchId.message}</p> : null}
          </div>
          <div className="space-y-2">
            <label htmlFor="payroll-staff-id" className="block text-xs font-semibold text-text-secondary">Staff *</label>
            <input id="payroll-staff-search" name="payrollStaffSearch" type="text" value={staffSearch} onChange={(e) => setStaffSearch(e.target.value)} placeholder={tOr('CREATE_SEARCH_STAFF', 'Search staff...')} aria-label={tOr('CREATE_SEARCH_STAFF', 'Search staff...')} className="min-h-11 w-full rounded-md border border-border bg-input px-3 text-xs text-text-primary placeholder:text-text-secondary" />
            <select
              id="payroll-staff-id"
              aria-invalid={Boolean(errors.staffId)}
              aria-describedby={errors.staffId ? 'payroll-staff-err' : undefined}
              disabled={staffQuery.isLoading}
              name={staffField.name}
              ref={staffField.ref}
              onBlur={staffField.onBlur}
              onChange={(e) => handleStaffChange(e.target.value)}
              className="min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary"
            >
              <option value="">{staffQuery.isLoading ? tOr('CREATE_LOADING_STAFF', 'Loading staff...') : tOr('CREATE_SELECT_STAFF', 'Select staff member')}</option>
              {filteredStaff.map((s) => <option key={s.id} value={s.id}>{`${s.name}${s.staffCode ? ` (${s.staffCode})` : ''}${s.roleLabel ? ` · ${s.roleLabel}` : ''}`}</option>)}
            </select>
            {errors.staffId ? <p id="payroll-staff-err" role="alert" className="text-xs text-danger-text">{errors.staffId.message}</p> : null}
            {!staffQuery.isLoading && staffOptions.length === 0 ? <p className="text-xs text-text-secondary">{tOr('CREATE_NO_STAFF_AVAILABLE', 'No active staff members found for this branch.')}</p> : null}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="payroll-month" className="block text-xs font-semibold text-text-secondary">Month (YYYY-MM) *</label>
              <input id="payroll-month" type="month" aria-invalid={Boolean(errors.payrollMonth)} aria-describedby={errors.payrollMonth ? 'payroll-month-err' : undefined} {...register('payrollMonth')} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary" />
              {errors.payrollMonth ? <p id="payroll-month-err" role="alert" className="mt-1 text-xs text-danger-text">{errors.payrollMonth.message}</p> : null}
            </div>
            <div>
              <label htmlFor="payroll-ccy" className="block text-xs font-semibold text-text-secondary">Currency</label>
              <select id="payroll-ccy" aria-invalid={Boolean(errors.currency)} aria-describedby={errors.currency ? 'payroll-ccy-err' : undefined} {...register('currency')} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary uppercase cursor-pointer">
                {CORE_CURRENCY_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>{opt.label}</option>
                ))}
                {watchedCurrency && !hasCoreCurrencyOption(watchedCurrency) && (
                  <option value={watchedCurrency}>{watchedCurrency}</option>
                )}
              </select>
              {errors.currency ? <p id="payroll-ccy-err" role="alert" className="mt-1 text-xs text-danger-text">{errors.currency.message}</p> : null}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="payroll-base" className="block text-xs font-semibold text-text-secondary">Base Salary *</label>
              <input id="payroll-base" type="number" step="0.01" min="0.01" aria-invalid={Boolean(errors.baseSalary)} aria-describedby={errors.baseSalary ? 'payroll-base-err' : undefined} {...register('baseSalary')} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary" />
              {errors.baseSalary ? <p id="payroll-base-err" role="alert" className="mt-1 text-xs text-danger-text">{errors.baseSalary.message}</p> : null}
            </div>
            <div>
              <label htmlFor="payroll-allow" className="block text-xs font-semibold text-text-secondary">Allowances</label>
              <input id="payroll-allow" type="number" step="0.01" min="0" aria-invalid={Boolean(errors.allowances)} aria-describedby={errors.allowances ? 'payroll-allow-err' : undefined} {...register('allowances')} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary" />
              {errors.allowances ? <p id="payroll-allow-err" role="alert" className="mt-1 text-xs text-danger-text">{errors.allowances.message}</p> : null}
            </div>
            <div>
              <label htmlFor="payroll-ded" className="block text-xs font-semibold text-text-secondary">Deductions</label>
              <input id="payroll-ded" type="number" step="0.01" min="0" aria-invalid={Boolean(errors.deductions)} aria-describedby={errors.deductions ? 'payroll-ded-err' : undefined} {...register('deductions')} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary" />
              {errors.deductions ? <p id="payroll-ded-err" role="alert" className="mt-1 text-xs text-danger-text">{errors.deductions.message}</p> : null}
            </div>
            <div>
              <label htmlFor="payroll-adv" className="block text-xs font-semibold text-text-secondary">Advance Deduction</label>
              <input id="payroll-adv" type="number" step="0.01" min="0" aria-invalid={Boolean(errors.advance)} aria-describedby={errors.advance ? 'payroll-adv-err' : undefined} {...register('advance')} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary" />
              {errors.advance ? <p id="payroll-adv-err" role="alert" className="mt-1 text-xs text-danger-text">{errors.advance.message}</p> : null}
            </div>
          </div>
          <DialogFooter className="gap-2 pt-2">
            <button type="button" disabled={isSubmitting} onClick={onClose} className="min-h-11 rounded-md border border-border px-4 text-xs font-semibold text-text-primary hover:bg-surface-hover">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="min-h-11 rounded-md bg-primary px-4 text-xs font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50">{isSubmitting ? 'Saving...' : 'Create Payroll'}</button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export default AdminStaffPayrollCreateModal;
