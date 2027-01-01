// RESPONSIBILITY: Accessible create/edit promo modal with %/Flat selector, decimal value, description, optional expiry, max uses, and plan targeting.
// FLOW: PageClient -> SuperadminPlansPromotionsCreateModal -> RHF+Zod submit with onInvalid focus+scroll.
'use client';

import type { Ref } from 'react';
import { Tag, X } from 'lucide-react';
import type { FieldErrors, UseFormHandleSubmit, UseFormRegister, UseFormSetFocus, UseFormSetValue, UseFormWatch } from 'react-hook-form';
import type { PromotionPlanOption, SuperadminBillingPromoFormValues } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/schemas/SuperadminPlansPromotionsPromoSchema';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface CreateModalProps {
  showModal: boolean;
  isEditing?: boolean;
  isSaving?: boolean;
  planOptions: readonly PromotionPlanOption[];
  isPlanOptionsLoading: boolean;
  promoDialogRef: Ref<HTMLDivElement>;
  requestClosePromo: () => void;
  handleSubmit: UseFormHandleSubmit<SuperadminBillingPromoFormValues>;
  handleSavePromo: (values: SuperadminBillingPromoFormValues) => void;
  register: UseFormRegister<SuperadminBillingPromoFormValues>;
  watch: UseFormWatch<SuperadminBillingPromoFormValues>;
  setValue: UseFormSetValue<SuperadminBillingPromoFormValues>;
  setFocus: UseFormSetFocus<SuperadminBillingPromoFormValues>;
  errors: FieldErrors<SuperadminBillingPromoFormValues>;
  translateValidationMessage: (msg?: string) => string;
  tCopy: (key: string) => string;
}

const INPUT_CLS =
  'min-h-11 w-full rounded-xl border border-border-input bg-input px-3.5 py-2 text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';
const LABEL_CLS = 'block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1.5';
const ERR_CLS = 'mt-1 text-xs text-danger-text';

const FIELD_ORDER: readonly (keyof SuperadminBillingPromoFormValues)[] = [
  'code', 'discountKind', 'discountValue', 'description', 'maxUses', 'expiry',
];

export default function SuperadminPlansPromotionsCreateModal({
  showModal,
  isEditing = false,
  isSaving = false,
  planOptions,
  isPlanOptionsLoading,
  promoDialogRef,
  requestClosePromo,
  handleSubmit,
  handleSavePromo,
  register,
  watch,
  setValue,
  setFocus,
  errors,
  translateValidationMessage,
  tCopy,
}: CreateModalProps) {
  if (!showModal) return null;

  const discountKind = watch('discountKind');
  const selectedPlanIds = watch('applicablePlanIds') ?? [];

  const handleInvalid = (invalidErrors: FieldErrors<SuperadminBillingPromoFormValues>) => {
    const firstKey = FIELD_ORDER.find((key) => Boolean(invalidErrors[key]));
    if (!firstKey) return;
    setFocus(firstKey);
    const idMap: Partial<Record<keyof SuperadminBillingPromoFormValues, string>> = {
      code: 'superadmin-billing-promo-code',
      discountKind: 'superadmin-billing-promo-kind',
      discountValue: 'superadmin-billing-promo-value',
      description: 'superadmin-billing-promo-description',
      maxUses: 'superadmin-billing-promo-max-uses',
      expiry: 'superadmin-billing-promo-expiry',
    };
    const elId = idMap[firstKey];
    if (elId && typeof document !== 'undefined') {
      document.getElementById(elId)?.scrollIntoView?.({ block: 'center' });
    }
  };

  const togglePlan = (planId: string) => {
    const lower = planId.toLowerCase();
    const exists = selectedPlanIds.some((id) => id.toLowerCase() === lower);
    const next = exists
      ? selectedPlanIds.filter((id) => id.toLowerCase() !== lower)
      : [...selectedPlanIds, lower];
    setValue('applicablePlanIds', next, { shouldDirty: true });
  };

  return (
    <ModalPortal><div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClosePromo();
      }}
    >
      <div
        ref={promoDialogRef}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-overlay p-5 sm:p-7 shadow-dialog space-y-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="superadmin-billing-promo-dialog-title"
        aria-describedby="superadmin-billing-promo-dialog-description"
        tabIndex={-1}
      >
        <div className="flex items-center justify-between pb-3 border-b border-border gap-2">
          <h2 id="superadmin-billing-promo-dialog-title" className="text-base sm:text-lg font-bold text-text-primary flex items-center gap-2 min-w-0">
            <Tag size={20} className="text-success-text shrink-0" aria-hidden="true" />
            <span className="truncate">{isEditing ? tCopy('COPY.PROMO_MODAL_EDIT_TITLE') : tCopy('COPY.CREATE_PROMO_CODE')}</span>
          </h2>
          <button
            type="button"
            onClick={requestClosePromo}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            aria-label={tCopy('COPY.CLOSE_PROMO_CODE_DIALOG')}
            data-testid="superadmin-billing-billing-overview-close-promo-code-dialog-5"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <p id="superadmin-billing-promo-dialog-description" className="text-xs text-text-secondary">
          {isEditing ? tCopy('COPY.PROMO_MODAL_EDIT_DESC') : tCopy('COPY.PROMO_MODAL_CREATE_DESC')}
        </p>

        <form onSubmit={handleSubmit(handleSavePromo, handleInvalid)} noValidate data-testid="superadmin-superadmin-billing-overview-page-client-form-line-245">
          <div className="space-y-4">
            <div>
              <label className={LABEL_CLS} htmlFor="superadmin-billing-promo-code">{tCopy('COPY.COUPON_CODE')}</label>
              <input
                maxLength={32}
                id="superadmin-billing-promo-code"
                type="text"
                autoComplete="off"
                placeholder={tCopy('COPY.E_G_DIWALI50')}
                className={`${INPUT_CLS} uppercase font-mono`}
                {...register('code')}
                aria-invalid={Boolean(errors.code)}
                aria-describedby={errors.code ? 'superadmin-billing-promo-code-error' : undefined}
                data-testid="superadmin-billing-billing-overview-superadmin-billing-promo-code-6"
              />
              {errors.code && <p id="superadmin-billing-promo-code-error" className={ERR_CLS} role="alert">{translateValidationMessage(errors.code.message)}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={LABEL_CLS} htmlFor="superadmin-billing-promo-kind">{tCopy('COPY.PROMO_DISCOUNT_TYPE')}</label>
                <select
                  id="superadmin-billing-promo-kind"
                  className={`${INPUT_CLS} cursor-pointer`}
                  {...register('discountKind')}
                  data-testid="superadmin_plans_promotions-discount-kind"
                >
                  <option value="PERCENT">{tCopy('COPY.PROMO_TYPE_PERCENT')}</option>
                  <option value="FIXED">{tCopy('COPY.PROMO_TYPE_FIXED')}</option>
                </select>
              </div>
              <div>
                <label className={LABEL_CLS} htmlFor="superadmin-billing-promo-value">
                  {discountKind === 'PERCENT' ? tCopy('COPY.PROMO_VALUE_PERCENT_LABEL') : tCopy('COPY.PROMO_VALUE_FIXED_LABEL')}
                </label>
                <input
                  id="superadmin-billing-promo-value"
                  type="text"
                  inputMode="decimal"
                  maxLength={16}
                  placeholder={discountKind === 'PERCENT' ? '20 or 12.5' : '500 or 999.50'}
                  className={INPUT_CLS}
                  {...register('discountValue')}
                  aria-invalid={Boolean(errors.discountValue)}
                  aria-describedby={errors.discountValue ? 'superadmin-billing-promo-value-error' : undefined}
                  data-testid="superadmin_plans_promotions-discount-value"
                />
                {errors.discountValue && <p id="superadmin-billing-promo-value-error" className={ERR_CLS} role="alert">{translateValidationMessage(errors.discountValue.message)}</p>}
              </div>
            </div>

            <div>
              <label className={LABEL_CLS} htmlFor="superadmin-billing-promo-description">{tCopy('COPY.PROMO_DESCRIPTION_LABEL')}</label>
              <textarea
                id="superadmin-billing-promo-description"
                rows={2}
                maxLength={500}
                placeholder={tCopy('COPY.PROMO_DESCRIPTION_PLACEHOLDER')}
                className={INPUT_CLS}
                {...register('description')}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={errors.description ? 'superadmin-billing-promo-description-error' : undefined}
              />
              {errors.description && <p id="superadmin-billing-promo-description-error" className={ERR_CLS} role="alert">{translateValidationMessage(errors.description.message)}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={LABEL_CLS} htmlFor="superadmin-billing-promo-max-uses">{tCopy('COPY.MAX_USES')}</label>
                <input
                  id="superadmin-billing-promo-max-uses"
                  type="number"
                  min={1}
                  max={1000000}
                  step={1}
                  className={INPUT_CLS}
                  {...register('maxUses', { valueAsNumber: true })}
                  aria-invalid={Boolean(errors.maxUses)}
                  aria-describedby={errors.maxUses ? 'superadmin-billing-promo-max-uses-error' : undefined}
                  data-testid="superadmin-billing-billing-overview-superadmin-billing-promo-max-uses-8"
                />
                {errors.maxUses && <p id="superadmin-billing-promo-max-uses-error" className={ERR_CLS} role="alert">{translateValidationMessage(errors.maxUses.message)}</p>}
              </div>
              <div>
                <label className={LABEL_CLS} htmlFor="superadmin-billing-promo-expiry">{tCopy('COPY.PROMO_EXPIRY_OPTIONAL_LABEL')}</label>
                <input
                  id="superadmin-billing-promo-expiry"
                  type="date"
                  className={INPUT_CLS}
                  {...register('expiry')}
                  aria-invalid={Boolean(errors.expiry)}
                  aria-describedby={errors.expiry ? 'superadmin-billing-promo-expiry-error' : undefined}
                  data-testid="superadmin-billing-billing-overview-superadmin-billing-promo-expiry-9"
                />
                {errors.expiry && <p id="superadmin-billing-promo-expiry-error" className={ERR_CLS} role="alert">{translateValidationMessage(errors.expiry.message)}</p>}
              </div>
            </div>

            <fieldset className="rounded-xl border border-border bg-surface p-3.5 space-y-2">
              <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {tCopy('COPY.PROMO_TARGET_PLANS_LABEL')}
              </legend>
              <p className="text-xs text-text-secondary">{tCopy('COPY.PROMO_TARGET_PLANS_HINT')}</p>
              {isPlanOptionsLoading ? (
                <p className="text-xs text-text-secondary">{tCopy('COPY.LOADING_MODULE')}</p>
              ) : planOptions.length === 0 ? (
                <p className="text-xs text-text-secondary">{tCopy('COPY.PROMO_ALL_PLANS')}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pt-1">
                  {planOptions.map((plan) => {
                    const checked = selectedPlanIds.some((id) => id.toLowerCase() === plan.id.toLowerCase());
                    return (
                      <label key={plan.id} className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-2 text-xs text-text-primary cursor-pointer min-h-11">
                        <input
                          id={`sa-promo-plan-${plan.id}`}
                          name={`promoPlan_${plan.id}`}
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePlan(plan.id)}
                          className="h-4 w-4 accent-primary cursor-pointer shrink-0"
                        />
                        <span className="min-w-0 break-words font-medium">{plan.name}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </fieldset>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-border mt-4">
            <button
              type="button"
              className="min-h-11 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-all"
              onClick={requestClosePromo}
              data-testid="superadmin-billing-billing-overview-cancel-10"
            >
              {tCopy('COPY.CANCEL')}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-11 inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-5 py-2 text-xs font-semibold text-on-primary shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-all motion-safe:active:scale-95 disabled:opacity-50"
              data-testid="superadmin-billing-billing-overview-generate-preview-11"
            >
              <span>{isSaving ? tCopy('COPY.PROMO_SAVING') : isEditing ? tCopy('COPY.PROMO_SAVE_CHANGES') : tCopy('COPY.CREATE_PROMO_CODE')}</span>
            </button>
          </div>
        </form>
      </div>
    </div></ModalPortal>
  );
}
