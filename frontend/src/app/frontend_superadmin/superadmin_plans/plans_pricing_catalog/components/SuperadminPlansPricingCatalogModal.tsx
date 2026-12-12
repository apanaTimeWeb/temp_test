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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto" onClick={onClose}>
      <div
        ref={modalRef}
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-indigo-500/30 bg-white dark:bg-[#0c0f28] p-5 sm:p-6 shadow-2xl space-y-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="subscription-plan-modal-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-indigo-500/20">
          <div className="flex items-center gap-2">
            <Package size={20} className="text-indigo-600 dark:text-indigo-400" />
            <h2 id="subscription-plan-modal-title" className="text-base sm:text-lg font-bold text-text-primary">
              {editPlan ? t('COPY.EDIT_PRICING_PLAN_PREVIEW') : t('COPY.CREATE_PRICING_PLAN_PREVIEW')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('COPY.CLOSE_PRICING_PLAN_DIALOG')}
            className="text-slate-600 dark:text-slate-400 hover:text-slate-200 text-sm font-bold p-1 cursor-pointer"
            data-testid="superadmin-subscriptions-subscriptions-overview-close-pricing-plan-dialog-5"
          >
            <X size={18} />
          </button>
        </div>

        {/* Quick Tier Presets */}
        <div className="flex items-center gap-2 pb-2">
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Quick Presets:</span>
          <button type="button" onClick={() => applyPreset('starter')} className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/25 border border-indigo-500/30">
            Starter (1 Branch)
          </button>
          <button type="button" onClick={() => applyPreset('pro')} className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 border border-emerald-500/30">
            Pro (3 Branches)
          </button>
          <button type="button" onClick={() => applyPreset('enterprise')} className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-purple-500/15 text-purple-700 dark:text-purple-300 hover:bg-purple-500/25 border border-purple-500/30">
            Enterprise (10+ Branches)
          </button>
        </div>

        <form onSubmit={handleSubmit(onSave)} noValidate className="space-y-4">
          {/* Plan Name & Pricing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1" htmlFor="subscription-plan-name">
                {t('COPY.PLAN_NAME')}
              </label>
              <input
                id="subscription-plan-name"
                type="text"
                maxLength={60}
                className="w-full rounded-xl border border-indigo-500/25 bg-white/60 dark:bg-slate-900/60 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:border-indigo-500"
                {...register('name')}
                data-testid="superadmin-subscriptions-subscriptions-overview-subscription-plan-name-6"
              />
              {errors.name && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{translateValidationMessage(errors.name.message)}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1" htmlFor="subscription-plan-price">
                {t('COPY.PRICE_MO')} (₹)
              </label>
              <input maxLength={30}
                id="subscription-plan-price"
                type="number"
                min={0.01}
                step="0.01"
                className="w-full rounded-xl border border-indigo-500/25 bg-white/60 dark:bg-slate-900/60 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                {...register('price', { valueAsNumber: true })}
                data-testid="superadmin-subscriptions-subscriptions-overview-subscription-plan-price-7"
              />
              {errors.price && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{translateValidationMessage(errors.price.message)}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1" htmlFor="subscription-plan-price-half">
                {t('COPY.PRICE_HALF_YEARLY')} (₹)
              </label>
              <input maxLength={30}
                id="subscription-plan-price-half"
                type="number"
                min={0}
                step="0.01"
                className="w-full rounded-xl border border-indigo-500/25 bg-white/60 dark:bg-slate-900/60 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                {...register('priceHalfYearly', { valueAsNumber: true })}
                data-testid="superadmin-subscriptions-subscriptions-overview-subscription-plan-price-half-10"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1" htmlFor="subscription-plan-price-annual">
                {t('COPY.PRICE_ANNUAL')} (₹)
              </label>
              <input maxLength={30}
                id="subscription-plan-price-annual"
                type="number"
                min={0}
                step="0.01"
                className="w-full rounded-xl border border-indigo-500/25 bg-white/60 dark:bg-slate-900/60 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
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
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300" role="alert">
              {translateValidationMessage(Object.values(errors)[0]?.message)}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-indigo-500/20">
            <button
              type="button"
              className="rounded-xl border border-border/80 bg-card/80 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 cursor-pointer motion-safe:transition-all"
              onClick={onClose}
              data-testid="superadmin-subscriptions-subscriptions-overview-cancel-11"
            >
              {t('COPY.CANCEL')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-500/25 cursor-pointer motion-safe:transition-all active:scale-95 disabled:opacity-50"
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
