// RESPONSIBILITY: Pure View layer for provisioning a new SaaS subscription (RHF v7 + Zod, live plans, promo quote, WCAG 2.2 AA).
// DATA FLOW: PageClient -> NewModal -> useSuperadminSubscriptionsOverviewNewModal -> onCreate mutation.
'use client';

import { useEffect } from 'react';
import { Controller } from 'react-hook-form';
import { useLocale, useTranslations } from 'next-intl';
import { Check, Loader2, PlusCircle, X } from 'lucide-react';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import type {
  SubscriptionLibraryCatalogItem,
  SubscriptionPlanCatalogItem,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewQueries';
import { useSuperadminSubscriptionsOverviewNewModal } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewNewModal';
import SuperadminSubscriptionsOverviewLibraryField from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewLibraryField';
import SuperadminSubscriptionsOverviewPromoField from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewPromoField';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/superadmin_subscriptions_overview.schema';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewFormatters';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface SuperadminSubscriptionsOverviewNewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (record: SuperadminSubscriptionRecord) => void;
  isCreating?: boolean;
  planCatalog?: SubscriptionPlanCatalogItem[];
  plansLoading?: boolean;
  plansError?: boolean;
  libraryCatalog?: SubscriptionLibraryCatalogItem[];
  librariesLoading?: boolean;
  librariesError?: boolean;
}

export default function SuperadminSubscriptionsOverviewNewModal({
  isOpen,
  onClose,
  onCreate,
  isCreating = false,
  planCatalog = [],
  plansLoading = false,
  plansError = false,
  libraryCatalog = [],
  librariesLoading = false,
  librariesError = false,
}: SuperadminSubscriptionsOverviewNewModalProps) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const locale = useLocale();
  const {
    form,
    appliedPromo,
    promoStatus,
    promoMessage,
    resetPromo,
    handleApplyPromo,
    handleClearPromo,
    handleRequestClose,
    submitForm,
  } = useSuperadminSubscriptionsOverviewNewModal({ isOpen, onClose, onCreate, planCatalog });

  const { register, control, getValues, setValue, watch, formState: { errors } } = form;

  const couponCode = watch('couponCode') ?? '';

  // Effect contract: close modal safely via Escape key while open.
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') void handleRequestClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleRequestClose]);

  if (!isOpen) return null;

  return (
    <ModalPortal><div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      onClick={() => void handleRequestClose()}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-sub-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-border gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <PlusCircle size={20} className="text-primary-text shrink-0" aria-hidden="true" />
            <h2 id="new-sub-modal-title" className="text-base sm:text-lg font-bold text-text-primary truncate">
              {t('COPY.NEW_MODAL_TITLE')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => void handleRequestClose()}
            aria-label={t('COPY.MODAL_CLOSE')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={submitForm} noValidate className="space-y-4 text-xs">
          <SuperadminSubscriptionsOverviewLibraryField
            control={control}
            errors={errors}
            getValues={getValues}
            setValue={setValue}
            libraryCatalog={libraryCatalog}
            librariesLoading={librariesLoading}
            librariesError={librariesError}
          />

          <div>
            <label htmlFor="new-sub-admin-email" className="block font-semibold uppercase tracking-wider text-text-primary mb-1">
              {t('COPY.NEW_MODAL_EMAIL_LABEL')} *
            </label>
            <input
              id="new-sub-admin-email"
              type="email"
              maxLength={SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_EMAIL_LENGTH}
              required
              placeholder={t('COPY.NEW_MODAL_EMAIL_PLACEHOLDER')}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'new-sub-admin-email-error' : undefined}
              {...register('email')}
              className={`w-full min-h-11 rounded-xl border bg-input px-3 py-2 text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${errors.email ? 'border-danger' : 'border-border focus:border-border-focus'}`}
            />
            {errors.email && (
              <p id="new-sub-admin-email-error" role="alert" className="text-danger-text text-xs mt-1">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="new-sub-plan-select" className="block font-semibold text-text-primary mb-1">
                {t('COPY.NEW_MODAL_PLAN_LABEL')} *
              </label>
              <Controller
                control={control}
                name="plan"
                render={({ field }) => (
                  <SearchableCombobox
                    id="new-sub-plan-select"
                    aria-label={t('COPY.NEW_MODAL_PLAN_LABEL')}
                    aria-invalid={Boolean(errors.plan)}
                    aria-describedby={errors.plan ? 'new-sub-plan-error' : undefined}
                    options={planCatalog.map<ComboboxOption>((p) => ({
                      value: p.name,
                      label: `${p.name} (${p.branches} · ${formatSuperadminSubscriptionsMajorPreviewCurrency(p.price, 'INR', locale)})`,
                    }))}
                    value={field.value}
                    onChange={(val) => {
                      field.onChange(val);
                      const found = planCatalog.find((p) => p.name === val);
                      if (found) {
                        if (found.id) setValue('planId', found.id, { shouldDirty: true });
                        setValue('customPrice', found.price, { shouldDirty: true });
                        setValue('branchesCount', found.branches, { shouldDirty: true });
                      }
                    }}
                    placeholder={
                      plansLoading
                        ? t('COPY.NEW_MODAL_PLANS_LOADING')
                        : plansError
                          ? t('COPY.NEW_MODAL_PLANS_ERROR')
                          : planCatalog.length === 0
                            ? t('COPY.NEW_MODAL_PLANS_EMPTY')
                            : t('COPY.NEW_MODAL_PLAN_PLACEHOLDER')
                    }
                    searchPlaceholder={t('COPY.NEW_MODAL_PLAN_SEARCH')}
                    disabled={plansLoading}
                    clearable={false}
                    countLabel={t('COPY.NEW_MODAL_PLANS_COUNT_LABEL')}
                  />
                )}
              />
              {errors.plan && (
                <p id="new-sub-plan-error" role="alert" className="text-danger-text text-xs mt-1">
                  {errors.plan.message}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="new-sub-branches" className="block font-semibold text-text-primary mb-1">
                {t('COPY.NEW_MODAL_BRANCHES_LABEL')}
              </label>
              <input
                id="new-sub-branches"
                type="number"
                min={1}
                max={SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_BRANCHES_COUNT}
                step={1}
                aria-invalid={Boolean(errors.branchesCount)}
                aria-describedby={errors.branchesCount ? 'new-sub-branches-error' : undefined}
                {...register('branchesCount', { valueAsNumber: true })}
                className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-text-primary focus:outline-none focus:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              {errors.branchesCount && (
                <p id="new-sub-branches-error" role="alert" className="text-danger-text text-xs mt-1">
                  {errors.branchesCount.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="new-sub-cycle" className="block font-semibold text-text-primary mb-1">
                {t('COPY.NEW_MODAL_CYCLE_LABEL')}
              </label>
              <select
                id="new-sub-cycle"
                {...register('cycle')}
                className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-text-primary focus:outline-none focus:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="Monthly">{t('COPY.CYCLE_MONTHLY')}</option>
                <option value="Half-Yearly">{t('COPY.CYCLE_HALF_YEARLY')}</option>
                <option value="Yearly">{t('COPY.NEW_MODAL_CYCLE_YEARLY')}</option>
              </select>
            </div>
            <div>
              <label htmlFor="new-sub-price" className="block font-semibold text-text-primary mb-1">
                {t('COPY.PRICE_MO')}
              </label>
              <input
                id="new-sub-price"
                type="number"
                min={0}
                step="0.01"
                aria-invalid={Boolean(errors.customPrice)}
                aria-describedby={errors.customPrice ? 'new-sub-price-error' : undefined}
                {...register('customPrice', { valueAsNumber: true })}
                className={`w-full min-h-11 rounded-xl border bg-input px-3 py-2 text-text-primary focus:outline-none focus:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring ${errors.customPrice ? 'border-danger' : 'border-border'}`}
              />
              {errors.customPrice?.message && (
                <p id="new-sub-price-error" role="alert" className="text-danger-text text-xs mt-1">
                  {errors.customPrice.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SuperadminSubscriptionsOverviewPromoField
              couponCode={couponCode}
              appliedCode={appliedPromo?.code}
              promoStatus={promoStatus}
              promoMessage={promoMessage}
              onChangeCode={(next) => {
                setValue('couponCode', next, { shouldDirty: true });
                if (appliedPromo && next.trim().toUpperCase() !== appliedPromo.code) resetPromo();
                else if (!next.trim() && promoStatus === 'invalid') resetPromo();
              }}
              onApply={() => void handleApplyPromo()}
              onClear={handleClearPromo}
            />
            <div className="flex items-center pt-2 sm:pt-5">
              <label className="flex items-center gap-2 cursor-pointer min-h-11">
                <input
                  type="checkbox"
                  {...register('isTrial')}
                  className="rounded accent-primary h-4 w-4"
                />
                <span className="font-semibold text-warning-text">{t('COPY.NEW_MODAL_TRIAL_LABEL')}</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              onClick={() => void handleRequestClose()}
              className="min-h-11 rounded-xl border border-border bg-card px-4 py-2 font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {t('COPY.CANCEL')}
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="inline-flex min-h-11 min-w-40 items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-5 py-2 font-semibold text-on-primary shadow-sm motion-safe:transition-all motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60 cursor-pointer"
            >
              {isCreating ? (
                <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <Check size={14} aria-hidden="true" />
              )}
              <span>{isCreating ? t('COPY.CREATING_SUBSCRIPTION') : t('COPY.CREATE_SUBSCRIPTION')}</span>
            </button>
          </div>
        </form>
      </div>
    </div></ModalPortal>
  );
}
