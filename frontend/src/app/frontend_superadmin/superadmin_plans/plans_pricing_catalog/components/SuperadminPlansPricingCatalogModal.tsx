// RESPONSIBILITY: Render the accessible, localized create/edit pricing plan modal with unsaved-changes confirmation.
// FLOW: PageClient -> SuperadminPlansPricingCatalogModal -> RHF+Zod form hook -> onSave callback.
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Package, X } from 'lucide-react';
import SuperadminPlansPricingCatalogModalFeatures from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogModalFeatures';
import SuperadminPlansPricingCatalogModalLimits from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogModalLimits';
import { useSuperadminPlansPricingCatalogConfirm } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/hooks/useSuperadminPlansPricingCatalogConfirm';
import { useSuperadminPlansPricingCatalogModalForm } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/hooks/useSuperadminPlansPricingCatalogModalForm';
import type {
  SuperadminSubscriptionPlan,
  SuperadminSubscriptionPlanFormValues,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';

interface SuperadminPlansPricingCatalogModalProps {
  isOpen: boolean;
  editPlan: SuperadminSubscriptionPlan | null;
  onClose: () => void;
  onSave: (values: SuperadminSubscriptionPlanFormValues) => void;
  translateValidationMessage: (msg?: string) => string;
  t: (key: string) => string;
}

const INPUT_CLS =
  'min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';
const LABEL_CLS = 'block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1';
const parseOptionalNumber = (v: string) => (v === '' || v == null ? undefined : Number(v));

export default function SuperadminPlansPricingCatalogModal({
  isOpen,
  editPlan,
  onClose,
  onSave,
  translateValidationMessage,
  t,
}: SuperadminPlansPricingCatalogModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const confirm = useSuperadminPlansPricingCatalogConfirm();
  const { register, handleSubmit, errors, isSubmitting, isDirty, applyPreset, watch, setValue, setFocus } =
    useSuperadminPlansPricingCatalogModalForm(isOpen, editPlan);

  const onInvalid = useCallback(
    (fieldErrors: Record<string, unknown>) => {
      const firstKey = Object.keys(fieldErrors)[0] as keyof SuperadminSubscriptionPlanFormValues | undefined;
      if (!firstKey) return;
      setFocus(firstKey);
      const idMap: Partial<Record<keyof SuperadminSubscriptionPlanFormValues, string>> = {
        name: 'subscription-plan-name',
        price: 'subscription-plan-price',
        priceHalfYearly: 'subscription-plan-price-half',
        priceAnnual: 'subscription-plan-price-annual',
        tierType: 'subscription-plan-tier-type',
        branches: 'subscription-plan-branches',
        adminUsers: 'subscription-plan-admins',
        staffUsers: 'subscription-plan-staff',
        members: 'subscription-plan-members',
        seatLimit: 'subscription-plan-seats',
        lockerLimit: 'subscription-plan-lockers',
        storage: 'subscription-plan-storage',
        smsCredits: 'subscription-plan-sms',
        whatsappCredits: 'subscription-plan-whatsapp',
        trialDays: 'subscription-plan-trial-days',
      };
      const el = idMap[firstKey] ? document.getElementById(idMap[firstKey]!) : null;
      if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    },
    [setFocus],
  );

  const requestClose = useCallback(async () => {
    if (isDirty) {
      const discard = await confirm(t('COPY.UNSAVED_CHANGES_WARNING'), {
        title: t('COPY.CONFIRM_DIALOG_TITLE'),
        cancelLabel: t('COPY.CONFIRM_DIALOG_CANCEL'),
        confirmLabel: t('COPY.CONFIRM_DIALOG_CONTINUE'),
        destructive: true,
      });
      if (!discard) return;
    }
    onClose();
  }, [confirm, isDirty, onClose, t]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      modalRef.current?.focus();
    }, 0);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) void requestClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, requestClose]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto"
      onClick={() => void requestClose()}
    >
      <div
        ref={modalRef}
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-border bg-overlay p-4 sm:p-6 shadow-dialog space-y-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="subscription-plan-modal-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-border gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Package size={20} className="text-primary-text shrink-0" aria-hidden="true" />
            <h2 id="subscription-plan-modal-title" className="text-base sm:text-lg font-bold text-text-primary truncate">
              {editPlan ? t('COPY.EDIT_PRICING_PLAN_PREVIEW') : t('COPY.CREATE_PRICING_PLAN_PREVIEW')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => void requestClose()}
            aria-label={t('COPY.CLOSE_PRICING_PLAN_DIALOG')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            data-testid="superadmin-subscriptions-subscriptions-overview-close-pricing-plan-dialog-5"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Quick Tier Presets */}
        <div className="flex flex-wrap items-center gap-2 pb-2">
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">{t('COPY.PLANS_QUICK_PRESETS')}</span>
          <button type="button" onClick={() => applyPreset('starter')} className="min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary-subtle text-primary-text hover:bg-surface-hover border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
            {t('COPY.PLANS_PRESET_STARTER')}
          </button>
          <button type="button" onClick={() => applyPreset('pro')} className="min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold bg-success-bg text-success-text hover:bg-surface-hover border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
            {t('COPY.PLANS_PRESET_PRO')}
          </button>
          <button type="button" onClick={() => applyPreset('enterprise')} className="min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-bg text-purple-text hover:bg-surface-hover border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
            {t('COPY.PLANS_PRESET_ENTERPRISE')}
          </button>
        </div>

        <form onSubmit={handleSubmit(onSave, onInvalid)} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className={LABEL_CLS} htmlFor="subscription-plan-name">{t('COPY.PLAN_NAME')}</label>
              <input
                id="subscription-plan-name"
                type="text"
                maxLength={60}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'subscription-plan-name-error' : undefined}
                className={INPUT_CLS}
                {...register('name')}
                data-testid="superadmin-subscriptions-subscriptions-overview-subscription-plan-name-6"
              />
              {errors.name && (
                <p id="subscription-plan-name-error" role="alert" className="mt-1 text-xs text-danger-text">
                  {translateValidationMessage(errors.name.message)}
                </p>
              )}
            </div>
            <div>
              <label className={LABEL_CLS} htmlFor="subscription-plan-tier-type">{t('COPY.PLANS_MODAL_TIER_TYPE')}</label>
              <select
                id="subscription-plan-tier-type"
                aria-invalid={Boolean(errors.tierType)}
                className={INPUT_CLS}
                {...register('tierType')}
                data-testid="superadmin_plans_pricing_catalog-tier-type-select"
              >
                <option value="Starter">Starter</option>
                <option value="Professional">Professional</option>
                <option value="Enterprise">Enterprise</option>
                <option value="Custom">Custom</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className={LABEL_CLS} htmlFor="subscription-plan-price">{t('COPY.PRICE_MO')}</label>
              <input
                id="subscription-plan-price"
                type="number"
                min={0.01}
                step="0.01"
                aria-invalid={Boolean(errors.price)}
                aria-describedby={errors.price ? 'subscription-plan-price-error' : undefined}
                className={INPUT_CLS}
                {...register('price', { valueAsNumber: true })}
                data-testid="superadmin-subscriptions-subscriptions-overview-subscription-plan-price-7"
              />
              {errors.price && (
                <p id="subscription-plan-price-error" role="alert" className="mt-1 text-xs text-danger-text">
                  {translateValidationMessage(errors.price.message)}
                </p>
              )}
            </div>
            <div>
              <label className={LABEL_CLS} htmlFor="subscription-plan-price-half">{t('COPY.PRICE_HALF_YEARLY')}</label>
              <input
                id="subscription-plan-price-half"
                type="number"
                min={0.01}
                step="0.01"
                aria-invalid={Boolean(errors.priceHalfYearly)}
                aria-describedby={errors.priceHalfYearly ? 'subscription-plan-price-half-error' : undefined}
                className={INPUT_CLS}
                {...register('priceHalfYearly', { setValueAs: parseOptionalNumber })}
                data-testid="superadmin-subscriptions-subscriptions-overview-subscription-plan-price-half-10"
              />
              {errors.priceHalfYearly && (
                <p id="subscription-plan-price-half-error" role="alert" className="mt-1 text-xs text-danger-text">
                  {translateValidationMessage(errors.priceHalfYearly.message)}
                </p>
              )}
            </div>
            <div>
              <label className={LABEL_CLS} htmlFor="subscription-plan-price-annual">{t('COPY.PRICE_ANNUAL')}</label>
              <input
                id="subscription-plan-price-annual"
                type="number"
                min={0.01}
                step="0.01"
                aria-invalid={Boolean(errors.priceAnnual)}
                aria-describedby={errors.priceAnnual ? 'subscription-plan-price-annual-error' : undefined}
                className={INPUT_CLS}
                {...register('priceAnnual', { setValueAs: parseOptionalNumber })}
                data-testid="superadmin-subscriptions-subscriptions-overview-subscription-plan-price-annual-11"
              />
              {errors.priceAnnual && (
                <p id="subscription-plan-price-annual-error" role="alert" className="mt-1 text-xs text-danger-text">
                  {translateValidationMessage(errors.priceAnnual.message)}
                </p>
              )}
            </div>
          </div>

          <SuperadminPlansPricingCatalogModalLimits
            register={register}
            errors={errors}
            translateValidationMessage={translateValidationMessage}
            t={t}
          />
          <SuperadminPlansPricingCatalogModalFeatures
            register={register}
            watch={watch}
            setValue={setValue}
            errors={errors}
            translateValidationMessage={translateValidationMessage}
            t={t}
          />

          {Object.keys(errors).length > 0 && (
            <div className="rounded-xl border border-danger bg-danger-bg px-3.5 py-2.5 text-xs text-danger-text" role="alert">
              {translateValidationMessage(Object.values(errors)[0]?.message)}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-border">
            <button
              type="button"
              className="min-h-11 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-all"
              onClick={() => void requestClose()}
              data-testid="superadmin-subscriptions-subscriptions-overview-cancel-11"
            >
              {t('COPY.CANCEL')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-11 inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-5 py-2 text-xs font-semibold text-on-primary shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-all motion-safe:active:scale-95 disabled:opacity-50"
              data-testid="superadmin-subscriptions-subscriptions-overview-updating-preview-12"
            >
              <span>{isSubmitting ? t('COPY.UPDATING_PREVIEW') : editPlan ? t('COPY.UPDATE_PREVIEW') : t('COPY.CREATE_PREVIEW_PLAN')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
