'use client';

import { useRef } from 'react';
import { Package, X } from 'lucide-react';
import type { SuperadminSubscriptionPlan, SuperadminSubscriptionPlanFormValues } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';
import SuperadminPlansPricingCatalogModalLimits from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogModalLimits';
import SuperadminPlansPricingCatalogModalFeatures from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogModalFeatures';
import { useSuperadminPlansPricingCatalogModalForm } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/hooks/useSuperadminPlansPricingCatalogModalForm';

interface SuperadminPlansPricingCatalogModalProps {
  isOpen: boolean;
  editPlan: SuperadminSubscriptionPlan | null;
  onClose: () => void;
  onSave: (values: SuperadminSubscriptionPlanFormValues) => void;
  translateValidationMessage: (msg?: string) => string;
  t: (key: string) => string;
}

const INPUT_CLS =
  'w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring';
const LABEL_CLS = 'block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1';

export default function SuperadminPlansPricingCatalogModal({
  isOpen,
  editPlan,
  onClose,
  onSave,
  translateValidationMessage,
  t,
}: SuperadminPlansPricingCatalogModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const { register, handleSubmit, errors, isSubmitting, applyPreset } =
    useSuperadminPlansPricingCatalogModalForm(isOpen, editPlan);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto" onClick={onClose}>
      <div
        ref={modalRef}
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-dialog space-y-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="subscription-plan-modal-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Package size={20} className="text-primary-text" />
            <h2 id="subscription-plan-modal-title" className="text-base sm:text-lg font-bold text-text-primary">
              {editPlan ? t('COPY.EDIT_PRICING_PLAN_PREVIEW') : t('COPY.CREATE_PRICING_PLAN_PREVIEW')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('COPY.CLOSE_PRICING_PLAN_DIALOG')}
            className="text-text-secondary hover:text-text-primary text-sm font-bold p-1 cursor-pointer"
            data-testid="superadmin-subscriptions-subscriptions-overview-close-pricing-plan-dialog-5"
          >
            <X size={18} />
          </button>
        </div>

        {/* Quick Tier Presets */}
        <div className="flex flex-wrap items-center gap-2 pb-2">
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Quick Presets:</span>
          <button type="button" onClick={() => applyPreset('starter')} className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-primary-subtle text-primary-text hover:bg-surface-hover border border-border cursor-pointer">
            Starter (1 Branch)
          </button>
          <button type="button" onClick={() => applyPreset('pro')} className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-success-bg text-success-text hover:opacity-90 border border-border cursor-pointer">
            Pro (3 Branches)
          </button>
          <button type="button" onClick={() => applyPreset('enterprise')} className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-purple-bg text-purple-text hover:opacity-90 border border-border cursor-pointer">
            Enterprise (10+ Branches)
          </button>
        </div>

        <form onSubmit={handleSubmit(onSave)} noValidate className="space-y-4">
          {/* Plan Name & Pricing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={LABEL_CLS} htmlFor="subscription-plan-name">
                {t('COPY.PLAN_NAME')}
              </label>
              <input
                id="subscription-plan-name"
                type="text"
                maxLength={60}
                className={INPUT_CLS}
                {...register('name')}
                data-testid="superadmin-subscriptions-subscriptions-overview-subscription-plan-name-6"
              />
              {errors.name && <p className="mt-1 text-xs text-danger-text">{translateValidationMessage(errors.name.message)}</p>}
            </div>
            <div>
              <label className={LABEL_CLS} htmlFor="subscription-plan-price">
                {t('COPY.PRICE_MO')} (₹)
              </label>
              <input maxLength={30}
                id="subscription-plan-price"
                type="number"
                min={0.01}
                step="0.01"
                className={INPUT_CLS}
                {...register('price', { valueAsNumber: true })}
                data-testid="superadmin-subscriptions-subscriptions-overview-subscription-plan-price-7"
              />
              {errors.price && <p className="mt-1 text-xs text-danger-text">{translateValidationMessage(errors.price.message)}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={LABEL_CLS} htmlFor="subscription-plan-price-half">
                {t('COPY.PRICE_HALF_YEARLY')} (₹)
              </label>
              <input maxLength={30}
                id="subscription-plan-price-half"
                type="number"
                min={0}
                step="0.01"
                className={INPUT_CLS}
                {...register('priceHalfYearly', { valueAsNumber: true })}
                data-testid="superadmin-subscriptions-subscriptions-overview-subscription-plan-price-half-10"
              />
            </div>
            <div>
              <label className={LABEL_CLS} htmlFor="subscription-plan-price-annual">
                {t('COPY.PRICE_ANNUAL')} (₹)
              </label>
              <input maxLength={30}
                id="subscription-plan-price-annual"
                type="number"
                min={0}
                step="0.01"
                className={INPUT_CLS}
                {...register('priceAnnual', { valueAsNumber: true })}
                data-testid="superadmin-subscriptions-subscriptions-overview-subscription-plan-price-annual-11"
              />
            </div>
          </div>

          {/* Limits subcomponent */}
          <SuperadminPlansPricingCatalogModalLimits register={register} t={t} />

          {/* Features & Policies subcomponent */}
          <SuperadminPlansPricingCatalogModalFeatures register={register} />

          {Object.keys(errors).length > 0 && (
            <div className="rounded-xl border border-border bg-danger-bg px-3.5 py-2.5 text-xs text-danger-text" role="alert">
              {translateValidationMessage(Object.values(errors)[0]?.message)}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-border">
            <button
              type="button"
              className="rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer motion-safe:transition-all"
              onClick={onClose}
              data-testid="superadmin-subscriptions-subscriptions-overview-cancel-11"
            >
              {t('COPY.CANCEL')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-5 py-2 text-xs font-semibold text-on-primary shadow-card cursor-pointer motion-safe:transition-all active:scale-95 disabled:opacity-50"
              data-testid="superadmin-subscriptions-subscriptions-overview-updating-preview-12"
            >
              <span>{isSubmitting ? t('COPY.UPDATING_PREVIEW') : editPlan ? t('COPY.UPDATE_PREVIEW') : t('COPY.CREATE_PREVIEW_PLAN')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
