'use client';

import { fetchManagerSubscriptionOptions } from '@/app/frontend_manager/manager_finance/finance_subscriptions/api/manager_finance_subscriptions.api';
import type { ManagerFinanceSubscriptionOptions } from '@/app/frontend_manager/manager_finance/finance_subscriptions/schemas/ManagerFinanceSubscriptionsApiSchema';
import { computeUpgradeProRataSummary, formatSubscriptionInr, lookupPlanShiftRateMinor } from '@/app/frontend_manager/manager_finance/finance_subscriptions/utils/ManagerFinanceSubscriptionsHelpers';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { splitIndividualFilterTokens } from '@/components/ui/select/MultiSelectDropdown';
import { Calculator, CheckCircle2, Loader2, TrendingUp, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useId, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

export interface SubscriptionRecord {
  id: number | string;
  studentName: string;
  smartId: string;
  plan: string;
  planDurationDays?: number;
  planPriceMinor?: number;
  shift: string;
  startDate: string;
  endDate: string;
  daysLeft: number;
  base: number;
  total: number;
  paid: number;
  due: number;
  status: string;
}

export interface ManagerFinanceSubscriptionsUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscription: SubscriptionRecord | null;
  onConfirmUpgrade: (id: number | string, newPlanName: string, newShift: string, netPayable: number) => void;
  onConfirmUpgradeAsync?: (
    id: number | string,
    newPlanName: string,
    newShift: string,
    netPayable: number,
    paymentMode: string,
    targetPlanId?: string,
    targetShiftId?: string,
  ) => Promise<boolean>;
}

function getUpgradePlanShiftIncompatibility(
  plan: { applicableShiftIds?: string[]; shiftSelectionMode?: string },
  shiftId: string | undefined,
): string | null {
  const mode = (plan.shiftSelectionMode || 'ALL_SHIFTS').toUpperCase();
  const bound = Array.isArray(plan.applicableShiftIds) ? plan.applicableShiftIds : [];
  if (bound.length === 0 || mode === 'ALL_SHIFTS') return null;
  if (!shiftId) return 'Select shift first';
  if (mode === 'ALL_COMBO' && bound.length > 1) return 'Multi-shift combo only';
  if (!bound.includes(shiftId)) return 'Different shift required';
  return null;
}

/** Accessible pro-rata plan/shift upgrade calculator dialog (zero hardcoded prices or shifts). */
export default function ManagerFinanceSubscriptionsUpgradeModal({
  isOpen,
  onClose,
  subscription,
  onConfirmUpgrade,
  onConfirmUpgradeAsync,
}: ManagerFinanceSubscriptionsUpgradeModalProps) {
  const t = useTranslations('manager.manager_subscriptions.ui');
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const planInputId = useId();
  const shiftInputId = useId();
  const rateInputId = useId();
  const [targetPlanName, setTargetPlanName] = useState('');
  const [targetShiftName, setTargetShiftName] = useState('');
  const [targetPlanId, setTargetPlanId] = useState<string | undefined>(undefined);
  const [targetShiftId, setTargetShiftId] = useState<string | undefined>(undefined);
  const [options, setOptions] = useState<ManagerFinanceSubscriptionOptions | null>(null);
  const [optionsFailed, setOptionsFailed] = useState(false);
  const [targetMonthlyRateInput, setTargetMonthlyRateInput] = useState('');
  const [paymentMode, setPaymentMode] = useState<'cash' | 'upi' | 'card'>('upi');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useModalScrollLock(isOpen && Boolean(subscription));

  useEffect(() => {
    if (!isOpen || !subscription) return;
    setTargetPlanName(subscription.plan || '');
    setTargetShiftName('');
    setTargetPlanId(undefined);
    setTargetShiftId(undefined);
    setTargetMonthlyRateInput('');
    setOptionsFailed(false);
    let active = true;
    void fetchManagerSubscriptionOptions().then((res) => {
      if (!active) return;
      if (res.success && res.data) {
        setOptions(res.data);
        const matchPlan = res.data.plans.find((p) => p.name.toLowerCase() === (subscription.plan || '').toLowerCase());
        const subShiftTokens = splitIndividualFilterTokens([subscription.shift || '']).map((tok) => tok.toLowerCase());
        const matchShift =
          res.data.shifts.find((s) => s.name.toLowerCase() === (subscription.shift || '').trim().toLowerCase()) ??
          res.data.shifts.find((s) => subShiftTokens.includes(s.name.trim().toLowerCase()));
        if (matchPlan) {
          setTargetPlanId(matchPlan.id);
          setTargetPlanName(matchPlan.name);
          const shiftOverride = matchShift ? lookupPlanShiftRateMinor(matchPlan.shiftRatesMinor, matchShift.name) : null;
          const hasShiftPrice = Boolean(matchShift?.monthlyPriceMinor && matchShift.monthlyPriceMinor > 0);
          const rateMinor = shiftOverride ?? (hasShiftPrice ? matchShift!.monthlyPriceMinor! : matchPlan.priceMinor);
          const denomDays = shiftOverride !== null || !hasShiftPrice ? Math.max(1, matchPlan.durationDays) : 30;
          setTargetMonthlyRateInput(((rateMinor * 30) / denomDays / 100).toFixed(2));
        }
        if (matchShift) {
          setTargetShiftId(matchShift.id);
          setTargetShiftName(matchShift.name);
        }
      } else {
        setOptionsFailed(true);
      }
    }).catch(() => {
      if (active) setOptionsFailed(true);
    });
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      active = false;
      window.removeEventListener('keydown', onKeyDown);
      if (prevFocus?.isConnected) prevFocus.focus();
    };
  }, [isOpen, subscription, onClose]);

  if (!isOpen || !subscription) return null;

  const selectedTargetPlan = targetPlanId ? options?.plans.find((p) => p.id === targetPlanId) : undefined;
  const selectedTargetShift = targetShiftId ? options?.shifts.find((s) => s.id === targetShiftId) : undefined;
  const subShiftTokens = splitIndividualFilterTokens([subscription.shift || '']).map((tok) => tok.toLowerCase());
  const currentShiftOpt =
    options?.shifts.find((s) => s.name.toLowerCase() === (subscription.shift || '').trim().toLowerCase()) ??
    options?.shifts.find((s) => subShiftTokens.includes(s.name.trim().toLowerCase()));
  const {
    isSamePlanShiftUpgrade, remainingDays, currentDailyRate, currentMonthlyRate,
    targetDailyRate, unusedCredit, targetCostForRemainingDays, netProRataPayable,
  } = computeUpgradeProRataSummary({
    planDurationDays: subscription.planDurationDays, planPriceMinor: subscription.planPriceMinor, total: subscription.total,
    daysLeft: subscription.daysLeft, planName: subscription.plan || '', shiftName: subscription.shift || '',
    targetMonthlyRateInput, selectedTargetPlan, selectedTargetShift, currentShiftOpt,
  });

  const handleUpgrade = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPlan = targetPlanName.trim();
    const cleanShift = targetShiftName.trim();
    if (!cleanPlan || !cleanShift) { toast.error(t('upgrade_modal_toast_missing'), { id: 'subscriptions-upgrade-missing' }); return; }
    if (selectedTargetPlan) {
      const blocked = getUpgradePlanShiftIncompatibility(selectedTargetPlan, targetShiftId);
      if (blocked) { toast.error(`Plan "${selectedTargetPlan.name}" cannot be used with this shift (${blocked}).`, { id: 'subscriptions-upgrade-shift-mismatch' }); return; }
    }
    if (cleanShift.toLowerCase() === subscription.shift.trim().toLowerCase() && cleanPlan.toLowerCase() === subscription.plan.trim().toLowerCase()) { toast.error(t('upgrade_modal_toast_same'), { id: 'subscriptions-upgrade-same' }); return; }
    if (!Number.isFinite(Number(targetMonthlyRateInput)) || (!isSamePlanShiftUpgrade && Number(targetMonthlyRateInput) <= 0)) { toast.error(t('upgrade_modal_toast_rate'), { id: 'subscriptions-upgrade-rate' }); return; }
    setIsSubmitting(true);
    try {
      if (onConfirmUpgradeAsync && !(await onConfirmUpgradeAsync(subscription.id, cleanPlan, cleanShift, netProRataPayable, paymentMode.toUpperCase(), targetPlanId, targetShiftId))) return;
      onConfirmUpgrade(subscription.id, cleanPlan, cleanShift, netProRataPayable);
      toast.success(t('upgrade_modal_toast_success', { student: subscription.studentName, shift: cleanShift, plan: cleanPlan, amount: formatSubscriptionInr(netProRataPayable) }), { id: 'subscriptions-upgrade-success' });
      onClose();
    } catch (err) { toast.error(resolveSafeApiErrorMessage(err instanceof Error ? err.message : undefined, undefined, t('upgrade_modal_toast_error')), { id: 'subscriptions-upgrade-error' }); }
    finally { setIsSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 backdrop-blur-sm p-4 motion-safe:animate-in fade-in" role="dialog" aria-modal="true" aria-labelledby={titleId} data-testid="manager-finance-upgrade-modal">
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-overlay p-6 shadow-dialog space-y-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-primary-subtle text-primary-text"><TrendingUp size={18} aria-hidden="true" /></div>
            <div>
              <h2 id={titleId} className="text-base font-bold text-text-primary">{t('upgrade_modal_title')}</h2>
              <p className="text-xs text-text-secondary">{t('upgrade_modal_subtitle')}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label={t('upgrade_modal_close_aria')} className="min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary p-1 rounded-lg hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleUpgrade} className="space-y-4">
          <div className="p-3.5 rounded-xl border border-border bg-card space-y-2 text-xs">
            <div className="flex justify-between items-center gap-2">
              <span className="text-text-secondary">{t('upgrade_modal_student_label')}</span>
              <span className="font-bold text-text-primary">{subscription.studentName} ({subscription.smartId})</span>
            </div>
            <div className="flex justify-between items-center gap-2">
              <span className="text-text-secondary">{t('upgrade_modal_current_label')}</span>
              <span className="font-semibold text-text-primary">{subscription.shift} ({subscription.plan}) • {formatSubscriptionInr(currentMonthlyRate)}{t('upgrade_modal_per_month')}</span>
            </div>
            <div className="flex justify-between items-center gap-2">
              <span className="text-text-secondary">{t('upgrade_modal_remaining_label')}</span>
              <span className="font-bold text-primary-text bg-primary-subtle px-2 py-0.5 rounded">{t('upgrade_modal_remaining_badge', { days: remainingDays })}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={planInputId} className="block text-xs font-semibold text-text-secondary mb-1">{t('upgrade_modal_target_plan_label')}</label>
              {options && options.plans.length > 0 ? (
                <select id={planInputId} name="targetPlanId" value={targetPlanId ?? ''} className="mgr-input w-full text-xs cursor-pointer" onChange={(e) => {
                  const selected = options.plans.find((p) => p.id === e.target.value);
                  setTargetPlanId(selected?.id);
                  setTargetPlanName(selected?.name ?? '');
                  if (!selected) { setTargetMonthlyRateInput(''); return; }
                  const isSame = selected.name.trim().toLowerCase() === (subscription.plan || '').trim().toLowerCase();
                  const shiftOverride = isSame && selectedTargetShift ? lookupPlanShiftRateMinor(selected.shiftRatesMinor, selectedTargetShift.name) : null;
                  const rateMinor = shiftOverride ?? (isSame && selectedTargetShift?.monthlyPriceMinor ? selectedTargetShift.monthlyPriceMinor : selected.priceMinor);
                  const denomDays = shiftOverride !== null || !(isSame && selectedTargetShift?.monthlyPriceMinor) ? Math.max(1, selected.durationDays) : 30;
                  setTargetMonthlyRateInput(((rateMinor * 30) / denomDays / 100).toFixed(2));
                }}>
                  <option value="">{t('upgrade_modal_select_plan')}</option>
                  {options.plans.map((p) => {
                    const blocked = getUpgradePlanShiftIncompatibility(p, targetShiftId);
                    const savings = p.comparePriceMinor && p.comparePriceMinor > p.priceMinor ? p.comparePriceMinor - p.priceMinor : 0;
                    const savingsText = savings > 0 ? ` • Save ${formatSubscriptionInr(savings / 100)}` : '';
                    const blockedText = blocked ? ` [${blocked}]` : '';
                    return (
                      <option key={p.id} value={p.id} disabled={Boolean(blocked)}>
                        {p.name} — {formatSubscriptionInr(p.priceMinor / 100)} ({Math.max(1, p.durationDays)}d){savingsText}{blockedText}
                      </option>
                    );
                  })}
                </select>
              ) : (
                <input id={planInputId} name="targetPlanName" type="text" maxLength={120} value={targetPlanName} onChange={(e) => { setTargetPlanId(undefined); setTargetPlanName(e.target.value); }} placeholder={t('upgrade_modal_plan_placeholder')} className="mgr-input w-full text-xs" />
              )}
            </div>
            <div>
              <label htmlFor={shiftInputId} className="block text-xs font-semibold text-text-secondary mb-1">{t('upgrade_modal_target_shift_label')}</label>
              {options && options.shifts.length > 0 ? (
                <select id={shiftInputId} name="targetShiftId" value={targetShiftId ?? ''} className="mgr-input w-full text-xs cursor-pointer" onChange={(e) => {
                  const selected = options.shifts.find((s) => s.id === e.target.value);
                  setTargetShiftId(selected?.id);
                  setTargetShiftName(selected?.name ?? '');
                  if (selected && selectedTargetPlan && selectedTargetPlan.name.trim().toLowerCase() === (subscription.plan || '').trim().toLowerCase()) {
                    const shiftOverride = lookupPlanShiftRateMinor(selectedTargetPlan.shiftRatesMinor, selected.name);
                    const rateMinor = shiftOverride ?? (selected.monthlyPriceMinor ?? 0);
                    const denomDays = shiftOverride !== null ? Math.max(1, selectedTargetPlan.durationDays) : 30;
                    setTargetMonthlyRateInput(((rateMinor * 30) / denomDays / 100).toFixed(2));
                  }
                }}>
                  <option value="">{t('upgrade_modal_select_shift')}</option>
                  {options.shifts.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              ) : (
                <input id={shiftInputId} name="targetShiftName" type="text" maxLength={80} value={targetShiftName} onChange={(e) => { setTargetShiftId(undefined); setTargetShiftName(e.target.value); }} placeholder={t('upgrade_modal_shift_placeholder')} className="mgr-input w-full text-xs" />
              )}
            </div>
          </div>

          {optionsFailed && (
            <p className="text-xs text-warning-text" role="status">
              {t('upgrade_modal_options_failed')}
            </p>
          )}

          <div>
            <label htmlFor={rateInputId} className="block text-xs font-semibold text-text-secondary mb-1">{t('upgrade_modal_target_rate_label')}</label>
            <input id={rateInputId} name="targetMonthlyRate" type="number" min="0.01" step="0.01" value={targetMonthlyRateInput} readOnly={Boolean(targetPlanId)} onChange={(e) => setTargetMonthlyRateInput(e.target.value)} placeholder={t('upgrade_modal_target_rate_placeholder')} className="mgr-input w-full text-xs font-mono" />
          </div>

          <div className="p-4 rounded-xl border border-border bg-primary-subtle space-y-2.5 text-xs" data-testid="pro-rata-calculator-breakdown">
            <div className="flex items-center gap-1.5 text-primary-text font-bold">
              <Calculator size={15} aria-hidden="true" />
              <span>{t('upgrade_modal_breakdown_title')}</span>
            </div>
            <div className="space-y-1.5 pt-1 border-t border-border">
              <div className="flex justify-between text-text-secondary">
                <span>{t('upgrade_modal_unused_credit', { days: remainingDays, rate: formatSubscriptionInr(currentDailyRate, 1) })}</span>
                <span className="font-medium text-success-text">- {formatSubscriptionInr(unusedCredit)}</span>
              </div>
              <div className="flex justify-between text-text-secondary">
                <span>{t('upgrade_modal_new_cost', { days: remainingDays, rate: formatSubscriptionInr(targetDailyRate, 1) })}</span>
                <span className="font-medium text-text-primary">+ {formatSubscriptionInr(targetCostForRemainingDays)}</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-border text-sm font-black text-text-primary">
                <span>{t('upgrade_modal_net_payable')}</span>
                <span className="text-base text-success-text">{formatSubscriptionInr(netProRataPayable)}</span>
              </div>
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold text-text-primary block mb-1">{t('upgrade_modal_payment_mode')}</span>
            <div className="grid grid-cols-3 gap-2">
              {(['cash', 'upi', 'card'] as const).map((m) => (
                <button type="button" key={m} onClick={() => setPaymentMode(m)} className={`min-h-11 py-2 text-xs font-semibold rounded-lg border text-center uppercase cursor-pointer motion-safe:transition-colors ${paymentMode === m ? 'bg-primary text-on-primary border-primary' : 'bg-card text-text-secondary border-border'}`}>
                  {t(`upgrade_modal_mode_${m}`)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
            <button type="button" onClick={onClose} className="mgr-btn-ghost min-h-11 text-xs">{t('upgrade_modal_cancel')}</button>
            <button type="submit" disabled={isSubmitting} data-testid="confirm-pro-rata-upgrade-btn" className="mgr-btn-primary min-h-11 text-xs flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed">
              {isSubmitting ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : <CheckCircle2 size={14} aria-hidden="true" />}
              <span>{isSubmitting ? t('upgrade_modal_upgrading') : t('upgrade_modal_confirm_btn', { amount: formatSubscriptionInr(netProRataPayable) })}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
