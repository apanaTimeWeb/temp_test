'use client';
// RESPONSIBILITY: RHF + Zod modal to submit a new daily cash settlement (POST /api/v1/admin/accounts/daily-settlements).

import type { CreateDailySettlementPayload } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import {
  getSettlementCurrencySpec,
  normalizeSettlementCurrency,
  parseMajorUnitsToMinor,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/AdminAccountsDailySettlementFormatters';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogHeader from '@/app/frontend_admin/components/ui/dialog/DialogHeader';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { SearchableCombobox } from '@/components/ui/combobox/SearchableCombobox';
import { apiFetch } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { CORE_CURRENCY_OPTIONS, hasCoreCurrencyOption } from '@/lib/currency_options';
import { logger } from '@/lib/logger';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, PlusCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SAFE_SLIP_RE = /^(https?:\/\/[^\s"'<>]+|\/(?!\/)[^\s"'<>\\]*)$/i;
const SHIFT_PRESETS = ['Morning Shift', 'Afternoon Shift', 'Evening Shift', 'Night Shift', 'Full Day'] as const;

type FormValues = {
  branchId: string; settlementDate: string; shiftName: string; managerId: string; managerName: string;
  currency: string; openingCash: string; cashCollected: string; upiCollected: string; expensesPaid: string;
  actualHandoverCash: string; bankReferenceNumber: string; bankDepositSlipUrl: string; managerNotes: string;
};

interface Props {
  isOpen: boolean; isSubmitting: boolean; defaultBranchId?: string; defaultDate: string;
  branches: ReadonlyArray<{ id: string; name: string }>;
  onClose: () => void; onConfirm: (payload: CreateDailySettlementPayload) => Promise<boolean>;
}

const isValidMoney = (raw: string, ccy: string) => parseMajorUnitsToMinor(raw, normalizeSettlementCurrency(ccy)) !== null;

export function AdminAccountsDailySettlementRecordModal({ isOpen, isSubmitting, defaultBranchId, defaultDate, branches, onClose, onConfirm }: Props) {
  const t = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT.MODAL_CREATE');
  const tl = useCallback((k: string, f: string) => (typeof t.has === 'function' && t.has(k) ? t(k) : f), [t]);
  const schema = useMemo(() => z.object({
    branchId: z.string().trim().regex(UUID_RE, tl('VAL_BRANCH', 'Valid branch UUID is required.')),
    settlementDate: z.string().trim().regex(ISO_DATE_RE, tl('VAL_DATE', 'Date must be YYYY-MM-DD.')).refine(
      (v) => v <= new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()),
      tl('VAL_DATE_FUTURE', 'Settlement date cannot be in the future.'),
    ),
    shiftName: z.string().trim().min(2, tl('VAL_SHIFT', 'Shift name must be 2–80 characters.')).max(80),
    managerId: z.string().trim().regex(UUID_RE, tl('VAL_MANAGER_ID', 'Valid manager UUID is required.')),
    managerName: z.string().trim().max(120),
    currency: z.string().trim().regex(/^[A-Za-z]{3}$/, tl('VAL_CURRENCY', 'Use 3-letter ISO currency code.')),
    openingCash: z.string().trim().min(1), cashCollected: z.string().trim().min(1), upiCollected: z.string().trim().min(1),
    expensesPaid: z.string().trim().min(1), actualHandoverCash: z.string().trim().min(1),
    bankReferenceNumber: z.string().trim().max(120),
    bankDepositSlipUrl: z.string().trim().max(1000).refine((v) => !v || SAFE_SLIP_RE.test(v), tl('VAL_SLIP', 'Must be http(s) URL or safe relative path.')),
    managerNotes: z.string().trim().max(2000),
  }).superRefine((v, ctx) => {
    for (const f of ['openingCash', 'cashCollected', 'upiCollected', 'expensesPaid', 'actualHandoverCash'] as const) {
      if (!isValidMoney(v[f], v.currency)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [f], message: tl('VAL_AMOUNT', 'Enter a valid non-negative amount.') });
    }
  }), [tl]);

  const { register, handleSubmit, reset, watch, setValue, formState: { errors, isSubmitting: formBusy } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { branchId: '', settlementDate: defaultDate, shiftName: '', managerId: '', managerName: '', currency: 'INR', openingCash: '0', cashCollected: '0', upiCollected: '0', expensesPaid: '0', actualHandoverCash: '0', bankReferenceNumber: '', bankDepositSlipUrl: '', managerNotes: '' },
  });
  const [shiftOptions, setShiftOptions] = useState<Array<{ id: string; name: string }>>([]);
  const [staffOptions, setStaffOptions] = useState<Array<{ id: string; name: string; roleLabel?: string | null }>>([]);
  const watchedBranchId = watch('branchId');
  const watchedManagerId = watch('managerId');
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      const user = getCurrentUser('admin');
      const resolvedBranch = defaultBranchId && defaultBranchId.toUpperCase() !== 'ALL' ? defaultBranchId : (branches[0]?.id ?? '');
      const userId = typeof user?.userId === 'string' && UUID_RE.test(user.userId) ? user.userId : '';
      const userName = typeof (user as { displayName?: string; name?: string } | null)?.displayName === 'string' ? (user as { displayName?: string }).displayName ?? '' : '';
      reset({ branchId: resolvedBranch, settlementDate: defaultDate, shiftName: 'Morning Shift', managerId: userId, managerName: userName, currency: 'INR', openingCash: '0', cashCollected: '0', upiCollected: '0', expensesPaid: '0', actualHandoverCash: '0', bankReferenceNumber: '', bankDepositSlipUrl: '', managerNotes: '' });
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, defaultBranchId, defaultDate, branches, reset]);

  useEffect(() => {
    if (!isOpen || !UUID_RE.test((watchedBranchId ?? '').trim())) { setShiftOptions([]); setStaffOptions([]); return; }
    let cancelled = false;
    const qs = `?branchId=${encodeURIComponent(watchedBranchId.trim())}`;
    void apiFetch<Array<{ id: string; name: string }>>(`/api/v1/admin/staff/attendance/shift-options${qs}`, { method: 'GET' })
      .then((res) => { if (!cancelled && res.success && Array.isArray(res.data)) setShiftOptions(res.data); })
      .catch((err) => {
        logger.warn('Failed to load shift options for daily settlement', { error: err instanceof Error ? err.message : String(err) });
        if (!cancelled) setShiftOptions([]);
      });
    void apiFetch<Array<{ id: string; name: string; roleLabel?: string | null }>>(`/api/v1/admin/staff/attendance/staff-options${qs}`, { method: 'GET' })
      .then((res) => { if (!cancelled && res.success && Array.isArray(res.data)) setStaffOptions(res.data); })
      .catch((err) => {
        logger.warn('Failed to load staff options for daily settlement', { error: err instanceof Error ? err.message : String(err) });
        if (!cancelled) setStaffOptions([]);
      });
    return () => { cancelled = true; };
  }, [isOpen, watchedBranchId]);

  const currentAdminOption = useMemo(() => {
    const user = getCurrentUser('admin');
    const uid = typeof user?.userId === 'string' && UUID_RE.test(user.userId) ? user.userId : '';
    const uname = typeof (user as { displayName?: string } | null)?.displayName === 'string' ? ((user as { displayName?: string }).displayName || 'Current Admin') : 'Current Admin';
    return uid ? { id: uid, name: uname, roleLabel: 'ADMIN' } : null;
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const combinedManagerOptions = useMemo(() => {
    const list = [...staffOptions];
    if (currentAdminOption && !list.some((s) => s.id === currentAdminOption.id)) list.unshift(currentAdminOption);
    return list;
  }, [staffOptions, currentAdminOption]);

  const busy = isSubmitting || formBusy;
  const watchedCurrency = (watch('currency') ?? '').trim().toUpperCase();
  const currency = normalizeSettlementCurrency(watchedCurrency);
  const step = getSettlementCurrencySpec(currency).decimals === 0 ? '1' : `0.${'0'.repeat(getSettlementCurrencySpec(currency).decimals - 1)}1`;

  const onSubmit = handleSubmit(async (v) => {
    const ccy = normalizeSettlementCurrency(v.currency);
    const openingCashMinor = parseMajorUnitsToMinor(v.openingCash, ccy);
    const cashCollectedMinor = parseMajorUnitsToMinor(v.cashCollected, ccy);
    const upiCollectedMinor = parseMajorUnitsToMinor(v.upiCollected, ccy);
    const expensesPaidMinor = parseMajorUnitsToMinor(v.expensesPaid, ccy);
    const actualHandoverCashMinor = parseMajorUnitsToMinor(v.actualHandoverCash, ccy);
    if (openingCashMinor === null || cashCollectedMinor === null || upiCollectedMinor === null || expensesPaidMinor === null || actualHandoverCashMinor === null) return;
    const ok = await onConfirm({
      branchId: v.branchId.trim(), settlementDate: v.settlementDate.trim(), shiftName: v.shiftName.trim(), managerId: v.managerId.trim(),
      ...(v.managerName.trim() ? { managerName: v.managerName.trim() } : {}),
      openingCashMinor, cashCollectedMinor, upiCollectedMinor, expensesPaidMinor, actualHandoverCashMinor, currency: ccy,
      ...(v.bankReferenceNumber.trim() ? { bankReferenceNumber: v.bankReferenceNumber.trim() } : {}),
      ...(v.bankDepositSlipUrl.trim() ? { bankDepositSlipUrl: v.bankDepositSlipUrl.trim() } : {}),
      ...(v.managerNotes.trim() ? { managerNotes: v.managerNotes.trim() } : {}),
    });
    if (ok) onClose();
  });

  const inputCls = (hasErr: boolean) => `w-full min-h-11 rounded-md border bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${hasErr ? 'border-danger' : 'border-border-input'}`;
  const errEl = (id: string, msg?: string) => (msg ? <p id={id} role="alert" className="text-xs text-danger-text">{msg}</p> : null);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto" data-testid="admin_accounts_daily_settlement-record-modal">
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <DialogHeader>
            <div className="flex items-center gap-2"><PlusCircle className="h-5 w-5 text-primary-text" aria-hidden="true" /><DialogTitle>{tl('TITLE', 'Record Daily Settlement')}</DialogTitle></div>
            <DialogDescription>{tl('DESCRIPTION', 'Submit a branch shift cash handover against server cashbook totals.')}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="rec-branch" className="block text-xs font-semibold text-text-primary">{tl('BRANCH', 'Branch')} *</label>
              <select id="rec-branch" disabled={branches.length === 0} {...register('branchId')} className={inputCls(Boolean(errors.branchId))}>
                {branches.length === 0 ? <option value="">No branches available</option> : branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              {errEl('rec-branch-err', errors.branchId?.message)}
            </div>
            <div className="space-y-1">
              <label htmlFor="rec-date" className="block text-xs font-semibold text-text-primary">{tl('DATE', 'Settlement Date')} *</label>
              <input id="rec-date" type="date" {...register('settlementDate')} className={inputCls(Boolean(errors.settlementDate))} />
              {errEl('rec-date-err', errors.settlementDate?.message)}
            </div>
            <div className="space-y-1">
              <label htmlFor="rec-shift" className="block text-xs font-semibold text-text-primary">{tl('SHIFT', 'Shift Name')} *</label>
              {shiftOptions.length > 0 ? (
                <select id="rec-shift" {...register('shiftName')} className={inputCls(Boolean(errors.shiftName))}>
                  <option value="">Select shift...</option>
                  {shiftOptions.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                </select>
              ) : (
                <>
                  <input id="rec-shift" list="rec-shift-presets" maxLength={80} {...register('shiftName')} className={inputCls(Boolean(errors.shiftName))} />
                  <datalist id="rec-shift-presets">{SHIFT_PRESETS.map((s) => <option key={s} value={s} />)}</datalist>
                </>
              )}
              {errEl('rec-shift-err', errors.shiftName?.message)}
            </div>
            <div className="space-y-1">
              <label htmlFor="rec-ccy" className="block text-xs font-semibold text-text-primary">{tl('CURRENCY', 'Currency')}</label>
              <select id="rec-ccy" {...register('currency')} className={`${inputCls(Boolean(errors.currency))} font-mono uppercase cursor-pointer`}>
                {CORE_CURRENCY_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>{opt.label}</option>
                ))}
                {watchedCurrency && !hasCoreCurrencyOption(watchedCurrency) && (
                  <option value={watchedCurrency}>{watchedCurrency}</option>
                )}
              </select>
              {errEl('rec-ccy-err', errors.currency?.message)}
            </div>
            <div className="space-y-1">
              <label htmlFor="rec-mgr-id" className="block text-xs font-semibold text-text-primary">{tl('MANAGER_LABEL', 'Manager / Staff')} *</label>
              <SearchableCombobox
                id="rec-mgr-id"
                value={watchedManagerId}
                onChange={(val) => {
                  setValue('managerId', val, { shouldValidate: true, shouldDirty: true });
                  const matched = combinedManagerOptions.find((m) => m.id === val);
                  if (matched) setValue('managerName', matched.name, { shouldDirty: true });
                }}
                options={combinedManagerOptions.map((s) => ({
                  value: s.id,
                  label: s.name,
                  subLabel: s.roleLabel ?? undefined,
                }))}
                placeholder="Select manager / staff..."
                searchPlaceholder="Search staff name..."
                countLabel="staff"
              />
              {errEl('rec-mgr-id-err', errors.managerId?.message)}
            </div>
            <div className="space-y-1">
              <label htmlFor="rec-mgr-name" className="block text-xs font-semibold text-text-primary">{tl('MANAGER_NAME', 'Manager Name (Optional)')}</label>
              <input id="rec-mgr-name" maxLength={120} {...register('managerName')} className={inputCls(Boolean(errors.managerName))} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {([
              ['openingCash', tl('OPENING_CASH', 'Opening Cash')],
              ['cashCollected', tl('CASH_COLLECTED', 'Cash Collected')],
              ['upiCollected', tl('UPI_COLLECTED', 'UPI Collected')],
              ['expensesPaid', tl('EXPENSES_PAID', 'Expenses Paid')],
              ['actualHandoverCash', tl('ACTUAL_HANDOVER', 'Actual Handover')],
            ] as const).map(([field, label]) => (
              <div key={field} className="space-y-1">
                <label htmlFor={`rec-${field}`} className="block text-xs font-semibold text-text-primary">{label} ({currency}) *</label>
                <input id={`rec-${field}`} type="number" step={step} min="0" {...register(field)} className={`${inputCls(Boolean(errors[field]))} font-mono`} />
                {errEl(`rec-${field}-err`, errors[field]?.message)}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="rec-bank-ref" className="block text-xs font-semibold text-text-primary">{tl('BANK_REF', 'Bank Ref / IMPS (Optional)')}</label>
              <input id="rec-bank-ref" maxLength={120} {...register('bankReferenceNumber')} className={`${inputCls(Boolean(errors.bankReferenceNumber))} font-mono`} />
            </div>
            <div className="space-y-1">
              <label htmlFor="rec-slip-url" className="block text-xs font-semibold text-text-primary">{tl('SLIP_URL', 'Deposit Slip URL (Optional)')}</label>
              <input id="rec-slip-url" maxLength={1000} {...register('bankDepositSlipUrl')} className={inputCls(Boolean(errors.bankDepositSlipUrl))} />
              {errEl('rec-slip-url-err', errors.bankDepositSlipUrl?.message)}
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor="rec-notes" className="block text-xs font-semibold text-text-primary">{tl('NOTES', 'Manager Notes (Optional)')}</label>
            <textarea id="rec-notes" rows={2} maxLength={2000} {...register('managerNotes')} className={inputCls(Boolean(errors.managerNotes))} />
          </div>
          <DialogFooter className="gap-2 pt-2">
            <button type="button" disabled={busy} onClick={onClose} className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer">{tl('CANCEL', 'Cancel')}</button>
            <button type="submit" disabled={busy} data-testid="admin_accounts_daily_settlement-record-submit" className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer">
              {busy ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" /> : null}
              <span>{busy ? tl('SUBMITTING', 'Submitting...') : tl('SUBMIT', 'Submit Settlement')}</span>
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AdminAccountsDailySettlementRecordModal;
