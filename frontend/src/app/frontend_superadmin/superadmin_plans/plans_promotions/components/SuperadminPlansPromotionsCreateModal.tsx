// RESPONSIBILITY: Render the accessible, localized create/edit promo code modal with z-30 overlay and RHF+Zod bindings.
// FLOW: PageClient -> SuperadminPlansPromotionsCreateModal -> RHF submit handler.
'use client';

import type { Ref } from 'react';
import { Tag, X } from 'lucide-react';
import type { FieldErrors, UseFormHandleSubmit, UseFormRegister } from 'react-hook-form';
import type { SuperadminBillingPromoFormValues } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/schemas/SuperadminPlansPromotionsPromoSchema';

interface CreateModalProps {
  showModal: boolean;
  isEditing?: boolean;
  isSaving?: boolean;
  promoDialogRef: Ref<HTMLDivElement>;
  requestClosePromo: () => void;
  handleSubmit: UseFormHandleSubmit<SuperadminBillingPromoFormValues>;
  handleSavePromo: (values: SuperadminBillingPromoFormValues) => void;
  register: UseFormRegister<SuperadminBillingPromoFormValues>;
  errors: FieldErrors<SuperadminBillingPromoFormValues>;
  translateValidationMessage: (msg?: string) => string;
  tCopy: (key: string) => string;
}

const INPUT_CLS =
  'min-h-10 w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';
const LABEL_CLS = 'block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1.5';
const ERR_CLS = 'mt-1 text-xs text-danger-text';

export default function SuperadminPlansPromotionsCreateModal({
  showModal,
  isEditing = false,
  isSaving = false,
  promoDialogRef,
  requestClosePromo,
  handleSubmit,
  handleSavePromo,
  register,
  errors,
  translateValidationMessage,
  tCopy,
}: CreateModalProps) {
  if (!showModal) return null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClosePromo();
      }}
    >
      <div
        ref={promoDialogRef}
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-overlay p-5 sm:p-7 shadow-dialog space-y-4"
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
            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            aria-label={tCopy('COPY.CLOSE_PROMO_CODE_DIALOG')}
            data-testid="superadmin-billing-billing-overview-close-promo-code-dialog-5"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <p id="superadmin-billing-promo-dialog-description" className="text-xs text-text-secondary">
          {isEditing ? tCopy('COPY.PROMO_MODAL_EDIT_DESC') : tCopy('COPY.PROMO_MODAL_CREATE_DESC')}
        </p>

        <form onSubmit={handleSubmit(handleSavePromo)} noValidate data-testid="superadmin-superadmin-billing-overview-page-client-form-line-245">
          <div className="space-y-4">
            <div>
              <label className={LABEL_CLS} htmlFor="superadmin-billing-promo-code">
                {tCopy('COPY.COUPON_CODE')}
              </label>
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
              {errors.code && (
                <p id="superadmin-billing-promo-code-error" className={ERR_CLS} role="alert">
                  {translateValidationMessage(errors.code.message)}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={LABEL_CLS} htmlFor="superadmin-billing-promo-discount">
                  {tCopy('COPY.DISCOUNT_FLAT')}
                </label>
                <input
                  maxLength={32}
                  id="superadmin-billing-promo-discount"
                  type="text"
                  placeholder={tCopy('COPY.E_G_20')}
                  className={INPUT_CLS}
                  {...register('discount')}
                  aria-invalid={Boolean(errors.discount)}
                  aria-describedby={errors.discount ? 'superadmin-billing-promo-discount-error' : undefined}
                  data-testid="superadmin-billing-billing-overview-superadmin-billing-promo-discount-7"
                />
                {errors.discount && (
                  <p id="superadmin-billing-promo-discount-error" className={ERR_CLS} role="alert">
                    {translateValidationMessage(errors.discount.message)}
                  </p>
                )}
              </div>
              <div>
                <label className={LABEL_CLS} htmlFor="superadmin-billing-promo-max-uses">
                  {tCopy('COPY.MAX_USES')}
                </label>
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
                {errors.maxUses && (
                  <p id="superadmin-billing-promo-max-uses-error" className={ERR_CLS} role="alert">
                    {translateValidationMessage(errors.maxUses.message)}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className={LABEL_CLS} htmlFor="superadmin-billing-promo-expiry">
                {tCopy('COPY.EXPIRY_DATE')}
              </label>
              <input
                id="superadmin-billing-promo-expiry"
                type="date"
                className={INPUT_CLS}
                {...register('expiry')}
                aria-invalid={Boolean(errors.expiry)}
                aria-describedby={errors.expiry ? 'superadmin-billing-promo-expiry-error' : undefined}
                data-testid="superadmin-billing-billing-overview-superadmin-billing-promo-expiry-9"
              />
              {errors.expiry && (
                <p id="superadmin-billing-promo-expiry-error" className={ERR_CLS} role="alert">
                  {translateValidationMessage(errors.expiry.message)}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-border mt-4">
            <button
              type="button"
              className="min-h-10 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-all"
              onClick={requestClosePromo}
              data-testid="superadmin-billing-billing-overview-cancel-10"
            >
              {tCopy('COPY.CANCEL')}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-10 inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-5 py-2 text-xs font-semibold text-on-primary shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-all motion-safe:active:scale-95 disabled:opacity-50"
              data-testid="superadmin-billing-billing-overview-generate-preview-11"
            >
              <span>
                {isSaving
                  ? tCopy('COPY.PROMO_SAVING')
                  : isEditing
                    ? tCopy('COPY.PROMO_SAVE_CHANGES')
                    : tCopy('COPY.CREATE_PROMO_CODE')}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
