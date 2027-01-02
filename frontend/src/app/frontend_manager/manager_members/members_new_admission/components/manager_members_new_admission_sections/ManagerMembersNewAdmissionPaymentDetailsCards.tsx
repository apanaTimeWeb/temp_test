'use client';

import type { ManagerMembersNewAdmissionAdmissionFormValues } from '@/app/frontend_manager/manager_members/members_new_admission/schemas/ManagerMembersNewAdmissionAdmissionSchema';
import { formatAdmissionInr, formatAdmissionIstIsoDate } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionStorageAndFormat';
import { AlertCircle, Calendar, IndianRupee, Info, MessageSquare, ShieldCheck, Tag } from 'lucide-react';
import type { UseFormRegister, UseFormSetValue } from 'react-hook-form';

interface SecurityDepositCardProps {
  register: UseFormRegister<ManagerMembersNewAdmissionAdmissionFormValues>;
  setValue?: UseFormSetValue<ManagerMembersNewAdmissionAdmissionFormValues>;
  watchedSecurityDeposit: string;
  watchedLocker?: string;
  defaultSecurityDeposit?: number;
  lockerPolicySecurityDeposit?: number;
}

export function ManagerMembersNewAdmissionSecurityDepositCard({
  register,
  setValue,
  watchedSecurityDeposit,
  watchedLocker,
  defaultSecurityDeposit,
  lockerPolicySecurityDeposit,
}: SecurityDepositCardProps) {
  const stdDeposit = Math.max(0, Number((defaultSecurityDeposit ?? 0).toFixed(2)));
  const hasPolicyLockerDeposit = typeof lockerPolicySecurityDeposit === 'number' && Number.isFinite(lockerPolicySecurityDeposit) && lockerPolicySecurityDeposit > 0;
  const lockerDeposit = hasPolicyLockerDeposit ? Math.max(0, Number(lockerPolicySecurityDeposit.toFixed(2))) : stdDeposit;
  return (
    <div className="mgr-form-field mgr-form-field-full p-4 rounded-xl border border-primary bg-surface space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck size={18} className="text-primary-text shrink-0" />
          <div>
            <div className="flex items-center gap-2">
              <label className="mgr-label !mb-0 font-bold text-primary-text" htmlFor="admission-security-deposit">
                Refundable Security Deposit
              </label>
              <span className="text-xs uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-primary-subtle text-primary-text border border-primary">
                100% Refundable on Exit
              </span>
            </div>
            <p className="text-xs text-text-secondary mt-0.5">
              Refundable deposit held securely in student account; returned upon membership exit and no-dues clearance.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          {[
            { key: 'none', val: '0', label: `${formatAdmissionInr(0)} None`, active: !watchedSecurityDeposit || watchedSecurityDeposit === '0' },
            { key: 'standard', val: String(stdDeposit), label: `${formatAdmissionInr(stdDeposit)} Standard Desk`, active: watchedSecurityDeposit === String(stdDeposit) },
            { key: 'locker', val: String(lockerDeposit), label: `${formatAdmissionInr(lockerDeposit)} Desk + Locker${hasPolicyLockerDeposit ? ' (Policy)' : ''}`, active: watchedSecurityDeposit === String(lockerDeposit) },
          ].map((preset) => (
            <button
              key={preset.key}
              type="button"
              onClick={() => setValue?.('securityDeposit', preset.val, { shouldValidate: true, shouldDirty: true })}
              className={`px-2.5 py-1 rounded-lg border text-xs font-medium motion-safe:transition-colors cursor-pointer ${
                preset.active
                  ? 'bg-primary-subtle border-primary text-primary-text font-bold'
                  : 'bg-surface border-border text-text-secondary hover:text-primary-text'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="mgr-input-icon-wrap flex-1">
          <IndianRupee size={18} strokeWidth={2} className="mgr-input-icon text-text-secondary" />
          <input
            id="admission-security-deposit"
            {...register('securityDeposit')}
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            onKeyDown={(e) => { if (['-', '+', 'e', 'E'].includes(e.key)) e.preventDefault(); }}
            className="mgr-input mgr-input-with-icon"
            placeholder={String(stdDeposit)}
          />
        </div>
        {watchedLocker && (
          <div className="text-xs text-warning-text bg-warning-bg border border-warning px-3 py-2 rounded-lg flex items-center gap-1.5 shrink-0">
            <Info size={14} />
            <span>
              Personal locker allotted — {hasPolicyLockerDeposit
                ? `branch locker policy deposit is ${formatAdmissionInr(lockerDeposit)} (tracked separately in Security Deposits ledger).`
                : `${formatAdmissionInr(stdDeposit)} or ${formatAdmissionInr(lockerDeposit)} security deposit recommended.`}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

interface PaymentStructureSelectorProps {
  setValue?: UseFormSetValue<ManagerMembersNewAdmissionAdmissionFormValues>;
  watchedPaymentType: string;
  finalPayable: number;
}

export function ManagerMembersNewAdmissionPaymentStructureSelector({
  setValue,
  watchedPaymentType,
  finalPayable,
}: PaymentStructureSelectorProps) {
  return (
    <div className="mgr-form-field mgr-form-field-full space-y-2">
      <label className="mgr-label font-bold text-primary-text">Payment Structure</label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            setValue?.('paymentType', 'full', { shouldValidate: true, shouldDirty: true });
            if (finalPayable > 0) setValue?.('amountPaid', String(finalPayable), { shouldValidate: true, shouldDirty: true });
            setValue?.('promiseDueDate', '', { shouldDirty: true });
            setValue?.('promiseRemarks', '', { shouldDirty: true });
          }}
          className={`flex items-start gap-3 p-3.5 rounded-xl border text-left motion-safe:transition-all cursor-pointer ${
            watchedPaymentType !== 'partial'
              ? 'border-success bg-success-bg ring-1 ring-success'
              : 'border-border bg-surface hover:bg-surface-hover'
          }`}
        >
          <div className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 ${
            watchedPaymentType !== 'partial' ? 'border-success bg-success' : 'border-border'
          }`}>
            {watchedPaymentType !== 'partial' && <div className="w-1.5 h-1.5 rounded-full bg-card" />}
          </div>
          <div>
            <p className="text-xs font-bold text-text-primary">Full Payment (Pay in Full)</p>
            <p className="text-xs text-text-secondary mt-0.5">
              Pay entire total fee of {formatAdmissionInr(finalPayable || 0)} today. No pending dues.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setValue?.('paymentType', 'partial', { shouldValidate: true, shouldDirty: true });
            const basePayable = Math.max(0, Number(finalPayable) || 0);
            const half = Math.round(basePayable / 2);
            const defaultPaid = basePayable > 0 ? String(half) : '';
            setValue?.('amountPaid', defaultPaid, { shouldValidate: true, shouldDirty: true });
            const nextWeek = new Date();
            nextWeek.setDate(nextWeek.getDate() + 7);
            setValue?.('promiseDueDate', formatAdmissionIstIsoDate(nextWeek), { shouldDirty: true });
            setValue?.('promiseRemarks', 'Balance token payment commitment recorded at admission.', { shouldDirty: true });
          }}
          className={`flex items-start gap-3 p-3.5 rounded-xl border text-left motion-safe:transition-all cursor-pointer ${
            watchedPaymentType === 'partial'
              ? 'border-warning bg-warning-bg ring-1 ring-warning'
              : 'border-border bg-surface hover:bg-surface-hover'
          }`}
        >
          <div className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 ${
            watchedPaymentType === 'partial' ? 'border-warning bg-warning' : 'border-border'
          }`}>
            {watchedPaymentType === 'partial' && <div className="w-1.5 h-1.5 rounded-full bg-card" />}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-bold text-text-primary">Partial Payment (Token Advance)</p>
              <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-warning-bg text-warning-text">Auto Promise</span>
            </div>
            <p className="text-xs text-text-secondary mt-0.5">
              Pay a token / partial amount today and auto-schedule a verified Payment Promise for the balance.
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}

interface PartialPromiseCardProps {
  register: UseFormRegister<ManagerMembersNewAdmissionAdmissionFormValues>;
  setValue?: UseFormSetValue<ManagerMembersNewAdmissionAdmissionFormValues>;
  balanceDue: number;
  currentPaid: number;
  totalDue: number;
}

export function ManagerMembersNewAdmissionPartialPromiseCard({
  register,
  setValue,
  balanceDue,
  currentPaid,
  totalDue,
}: PartialPromiseCardProps) {
  const todayIst = formatAdmissionIstIsoDate();
  const setDaysOffset = (days: number | 'monthEnd') => {
    const now = new Date();
    const target = days === 'monthEnd' ? new Date(now.getFullYear(), now.getMonth() + 1, 0) : new Date(now.getTime() + days * 24 * 3600 * 1000);
    setValue?.('promiseDueDate', formatAdmissionIstIsoDate(target), { shouldDirty: true });
  };

  return (
    <div className="mgr-form-field mgr-form-field-full p-4 rounded-xl border border-warning bg-warning-bg space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-warning">
        <div className="flex items-center gap-2">
          <AlertCircle size={18} className="text-warning-text shrink-0" />
          <div>
            <h4 className="text-xs font-bold text-warning-text">
              Balance Due: {formatAdmissionInr(balanceDue)} (Token Advance Received)
            </h4>
            <p className="text-xs text-warning-text">
              Paid {formatAdmissionInr(currentPaid)} out of {formatAdmissionInr(totalDue)}. Remaining balance will be registered as an auto-tracked Payment Promise.
            </p>
          </div>
        </div>
        <div className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-warning-bg text-warning-text border border-warning">
          DUE: {formatAdmissionInr(balanceDue)}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="mgr-label !mb-0 text-warning-text" htmlFor="admission-promise-date">Promise Due Date *</label>
            <div className="flex items-center gap-1 text-xs">
              <button type="button" onClick={() => setDaysOffset(7)} className="px-1.5 py-0.5 rounded bg-surface border border-border text-text-secondary hover:text-primary-text motion-safe:transition-colors cursor-pointer">+7 Days</button>
              <button type="button" onClick={() => setDaysOffset(14)} className="px-1.5 py-0.5 rounded bg-surface border border-border text-text-secondary hover:text-primary-text motion-safe:transition-colors cursor-pointer">+14 Days</button>
              <button type="button" onClick={() => setDaysOffset('monthEnd')} className="px-1.5 py-0.5 rounded bg-surface border border-border text-text-secondary hover:text-primary-text motion-safe:transition-colors cursor-pointer">Month End</button>
            </div>
          </div>
          <div className="mgr-input-icon-wrap">
            <Calendar size={18} strokeWidth={2} className="mgr-input-icon text-text-secondary" />
            <input id="admission-promise-date" {...register('promiseDueDate')} type="date" min={todayIst} className="mgr-input mgr-input-with-icon" />
          </div>
        </div>

        <div>
          <label className="mgr-label text-warning-text" htmlFor="admission-promise-remarks">Promise Remarks / Notes</label>
          <div className="mgr-input-icon-wrap">
            <MessageSquare size={18} strokeWidth={2} className="mgr-input-icon text-text-secondary" />
            <input maxLength={250} id="admission-promise-remarks" {...register('promiseRemarks')} type="text" className="mgr-input mgr-input-with-icon" placeholder="e.g. Student promised to pay remaining balance next week" />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-warning-text pt-1">
        <Tag size={14} className="text-warning-text shrink-0" />
        <span>
          <strong>Auto-Creates Payment Promise:</strong> Saving admission will automatically record this {formatAdmissionInr(balanceDue)} promise into Finance › Payment Promises with automatic due date alerts.
        </span>
      </div>
    </div>
  );
}
