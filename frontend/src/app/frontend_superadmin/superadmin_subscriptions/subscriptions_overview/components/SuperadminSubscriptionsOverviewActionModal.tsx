// RESPONSIBILITY: Pure View layer for managing tenant subscription lifecycle via RHF v7 + Zod (<= 300 lines).
// DATA FLOW: PageClient -> ActionModal -> useSuperadminSubscriptionsOverviewActionModal -> onSave mutation.
'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Calendar, Check, Loader2, Package, ShieldAlert, X } from 'lucide-react';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import type { SubscriptionPlanCatalogItem } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewQueries';
import { useSuperadminSubscriptionsOverviewActionModal } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewActionModal';
import SuperadminSubscriptionsOverviewQuickControls from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewQuickControls';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS, SUPERADMIN_SUBSCRIPTION_DISPLAY_STATUSES } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/superadmin_subscriptions_overview.schema';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewFormatters';
import { displayValue } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewDisplayValue';

interface SuperadminSubscriptionsOverviewActionModalProps {
  subscription: SuperadminSubscriptionRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: SuperadminSubscriptionRecord, reason?: string) => void;
  isSaving?: boolean;
  planCatalog?: SubscriptionPlanCatalogItem[];
}

export default function SuperadminSubscriptionsOverviewActionModal({
  subscription,
  isOpen,
  onClose,
  onSave,
  isSaving = false,
  planCatalog = [],
}: SuperadminSubscriptionsOverviewActionModalProps) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const locale = useLocale();
  const [renewalDate, setRenewalDate] = useState('');
  const { form, handleRequestClose, submitForm } = useSuperadminSubscriptionsOverviewActionModal({
    subscription, isOpen, onClose, onSave: (updated, reason) => onSave({ ...updated, renewalDate: renewalDate || undefined }, reason), planCatalog,
  });
  const { register, setValue, watch, formState: { errors } } = form;
  const selectedPlan = watch('plan');
  const autoRenewal = watch('autoRenewal');

  // Effect contract: synchronize local renewalDate display picker with active subscription record.
  useEffect(() => {
    if (isOpen && subscription) setRenewalDate(subscription.renewalDate ?? '');
  }, [isOpen, subscription]);

  // Effect contract: close dialog safely on Escape while open.
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') void handleRequestClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleRequestClose]);

  const handleExtendDays = (days: number) => {
    const parsed = renewalDate ? new Date(renewalDate) : new Date();
    const base = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
    base.setDate(base.getDate() + days);
    setRenewalDate(base.toISOString().split('T')[0] ?? '');
  };

  if (!isOpen || !subscription) return null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-3 sm:p-4 overflow-y-auto" onClick={() => void handleRequestClose()}>
      <div className="w-full max-w-lg rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog space-y-3.5 max-h-[90vh] overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="action-sub-modal-title" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between pb-2.5 border-b border-border gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Package size={20} className="text-primary-text shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2 id="action-sub-modal-title" className="text-base font-bold text-text-primary truncate">{t('COPY.ACTION_MODAL_TITLE')}</h2>
              <p className="text-xs text-primary-text font-medium truncate">{subscription.tenant}</p>
            </div>
          </div>
          <button type="button" onClick={() => void handleRequestClose()} aria-label={t('COPY.MODAL_CLOSE')} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <SuperadminSubscriptionsOverviewQuickControls
          onActivate={() => { setValue('status', 'Active', { shouldDirty: true }); setValue('autoRenewal', true, { shouldDirty: true }); }}
          onPause={() => { setValue('status', 'Suspended', { shouldDirty: true }); setValue('autoRenewal', false, { shouldDirty: true }); }}
          onCancel={() => { setValue('status', 'Cancelled', { shouldDirty: true }); setValue('autoRenewal', false, { shouldDirty: true }); }}
          onFreeTier={() => { setValue('mrr', 0, { shouldDirty: true }); setValue('discountPercent', 100, { shouldDirty: true }); }}
        />

        <form onSubmit={submitForm} noValidate className="space-y-3 text-xs">
          <div>
            <label htmlFor="action-sub-plan" className="block font-semibold uppercase tracking-wider text-text-primary mb-1">{t('COPY.ACTION_PLAN_LABEL')}</label>
            <select
              id="action-sub-plan"
              aria-invalid={Boolean(errors.plan)}
              aria-describedby={errors.plan ? 'action-sub-plan-error' : undefined}
              {...register('plan', {
                onChange: (e) => {
                  const found = planCatalog.find((p) => p.name === e.target.value);
                  if (found) setValue('mrr', found.price, { shouldDirty: true });
                },
              })}
              className={`w-full min-h-11 rounded-xl border bg-input px-3 py-1.5 text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${errors.plan ? 'border-danger-border' : 'border-border focus:border-border-focus'}`}
            >
              {selectedPlan && !planCatalog.some((p) => p.name === selectedPlan) && <option value={selectedPlan}>{selectedPlan}</option>}
              {planCatalog.map((p) => (
                <option key={p.name} value={p.name}>{p.name} ({formatSuperadminSubscriptionsMajorPreviewCurrency(p.price, 'INR', locale)})</option>
              ))}
            </select>
            {errors.plan && <p id="action-sub-plan-error" role="alert" className="mt-1 text-danger-text text-xs">{errors.plan.message}</p>}
          </div>

          <div>
            <label htmlFor="action-sub-status" className="block font-semibold uppercase tracking-wider text-text-primary mb-1">{t('COPY.ACTION_STATUS_LABEL')}</label>
            <select id="action-sub-status" aria-invalid={Boolean(errors.status)} {...register('status')} className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-1.5 text-text-primary focus:outline-none focus:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring">
              {SUPERADMIN_SUBSCRIPTION_DISPLAY_STATUSES.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
            </select>
          </div>

          <div className="p-2.5 rounded-xl border border-border bg-surface space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <label htmlFor="action-sub-renewal" className="font-semibold text-text-primary flex items-center gap-1">
                <Calendar size={14} className="text-primary-text" aria-hidden="true" /> {t('COPY.ACTION_RENEWAL_LABEL')}
              </label>
              <span className="text-xs text-text-secondary">{displayValue(renewalDate)}</span>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input id="action-sub-renewal" type="date" value={renewalDate} onChange={(e) => setRenewalDate(e.target.value)} className="flex-1 min-h-11 rounded-xl border border-border bg-input px-2.5 py-1 text-text-primary text-xs focus:outline-none focus:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring" />
              <div className="flex items-center gap-1">
                {[15, 30, 90].map((d) => (
                  <button key={d} type="button" onClick={() => handleExtendDays(d)} className="min-h-11 px-2.5 py-1 rounded-lg border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover font-mono text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">+{d}d</button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="action-sub-cycle" className="block font-semibold text-text-primary mb-1">{t('COPY.NEW_MODAL_CYCLE_LABEL')}</label>
              <select id="action-sub-cycle" {...register('cycle')} className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-1.5 text-text-primary focus:outline-none focus:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring">
                <option value="Monthly">{t('COPY.CYCLE_MONTHLY')}</option>
                <option value="Half-Yearly">{t('COPY.CYCLE_HALF_YEARLY')}</option>
                <option value="Yearly">{t('COPY.CYCLE_YEARLY')}</option>
              </select>
            </div>
            <div>
              <label htmlFor="action-sub-price" className="block font-semibold text-text-primary mb-1">{t('COPY.PRICE_MO')}</label>
              <input id="action-sub-price" type="number" min={0} step="0.01" aria-invalid={Boolean(errors.mrr)} aria-describedby={errors.mrr ? 'action-sub-price-error' : undefined} {...register('mrr', { valueAsNumber: true })} className={`w-full min-h-11 rounded-xl border bg-input px-3 py-1.5 text-text-primary font-mono focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${errors.mrr ? 'border-danger-border' : 'border-border focus:border-border-focus'}`} />
              {errors.mrr && <p id="action-sub-price-error" role="alert" className="mt-1 text-danger-text text-xs">{errors.mrr.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="action-sub-grace" className="block font-semibold text-text-primary mb-1">{t('COPY.ACTION_GRACE_LABEL')}</label>
              <input id="action-sub-grace" type="number" min={0} max={SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_GRACE_PERIOD_DAYS} step={1} aria-invalid={Boolean(errors.gracePeriodDays)} aria-describedby={errors.gracePeriodDays ? 'action-sub-grace-error' : undefined} {...register('gracePeriodDays', { valueAsNumber: true })} className={`w-full min-h-11 rounded-xl border bg-input px-3 py-1.5 text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${errors.gracePeriodDays ? 'border-danger-border' : 'border-border focus:border-border-focus'}`} />
              {errors.gracePeriodDays && <p id="action-sub-grace-error" role="alert" className="mt-1 text-danger-text text-xs">{errors.gracePeriodDays.message}</p>}
            </div>
            <div>
              <label htmlFor="action-sub-discount" className="block font-semibold text-text-primary mb-1">{t('COPY.ACTION_DISCOUNT_LABEL')}</label>
              <input id="action-sub-discount" type="number" min={0} max={SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_DISCOUNT_PERCENT} step="0.1" aria-invalid={Boolean(errors.discountPercent)} aria-describedby={errors.discountPercent ? 'action-sub-discount-error' : undefined} {...register('discountPercent', { valueAsNumber: true })} className={`w-full min-h-11 rounded-xl border bg-input px-3 py-1.5 text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${errors.discountPercent ? 'border-danger-border' : 'border-border focus:border-border-focus'}`} />
              {errors.discountPercent && <p id="action-sub-discount-error" role="alert" className="mt-1 text-danger-text text-xs">{errors.discountPercent.message}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="action-sub-reason" className="block font-semibold text-text-primary mb-1">{t('COPY.ACTION_REASON_LABEL')}</label>
            <input id="action-sub-reason" type="text" maxLength={SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_REASON_LENGTH} placeholder={t('COPY.ACTION_REASON_PLACEHOLDER')} {...register('reason')} className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-1.5 text-text-primary focus:outline-none focus:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring" />
          </div>

          <label className="flex items-center gap-2 p-2.5 rounded-xl bg-surface border border-border cursor-pointer min-h-11">
            <input type="checkbox" checked={autoRenewal} onChange={(e) => setValue('autoRenewal', e.target.checked, { shouldDirty: true })} className="rounded accent-primary h-4 w-4" />
            <div>
              <span className="font-semibold text-text-primary">{t('COPY.ACTION_AUTO_RENEWAL_LABEL')}</span>
              <p className="text-xs text-text-secondary">{t('COPY.ACTION_AUTO_RENEWAL_HINT')}</p>
            </div>
          </label>

          <div className="p-2.5 rounded-xl border border-success-border bg-success-bg text-success-text text-xs flex items-start gap-1.5">
            <ShieldAlert size={14} className="text-success-text shrink-0 mt-0.5" aria-hidden="true" />
            <span><strong>{t('COPY.SAFETY_POLICY_TITLE')}</strong> {t('COPY.SAFETY_POLICY_BODY')}</span>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-border">
            <button type="button" onClick={() => void handleRequestClose()} className="min-h-11 rounded-xl border border-border bg-card px-4 py-2 font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">{t('COPY.CANCEL')}</button>
            <button type="submit" disabled={isSaving} className="inline-flex min-h-11 min-w-36 items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2 font-semibold text-on-primary shadow-card motion-safe:transition-all motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60 cursor-pointer">
              {isSaving ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : <Check size={14} aria-hidden="true" />}
              <span>{isSaving ? t('COPY.APPLYING_CHANGES') : t('COPY.APPLY_CHANGES')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
