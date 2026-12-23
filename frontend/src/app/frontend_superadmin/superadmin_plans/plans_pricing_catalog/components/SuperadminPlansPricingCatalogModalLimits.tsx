// RESPONSIBILITY: Render localized capacity, storage, and messaging credit inputs with per-field inline validation errors.
// FLOW: Modal -> SuperadminPlansPricingCatalogModalLimits -> RHF register bindings.
'use client';

import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import type { SuperadminSubscriptionPlanFormValues } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';

interface SuperadminPlansPricingCatalogModalLimitsProps {
  register: UseFormRegister<SuperadminSubscriptionPlanFormValues>;
  errors: FieldErrors<SuperadminSubscriptionPlanFormValues>;
  translateValidationMessage: (msg?: string) => string;
  t: (key: string) => string;
}

const LIMIT_INPUT_CLS =
  'min-h-11 w-full rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';
const LIMIT_LABEL_CLS = 'block text-xs font-semibold text-text-secondary mb-1';
const parseOptionalNumber = (v: string) => (v === '' || v == null ? undefined : Number(v));

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-xs text-danger-text">
      {message}
    </p>
  );
}

export default function SuperadminPlansPricingCatalogModalLimits({
  register,
  errors,
  translateValidationMessage,
  t,
}: SuperadminPlansPricingCatalogModalLimitsProps) {
  const errMsg = (key: keyof SuperadminSubscriptionPlanFormValues) =>
    errors[key]?.message ? translateValidationMessage(String(errors[key]?.message)) : undefined;

  return (
    <div className="space-y-3.5">
      <div className="pt-2 border-t border-border">
        <h4 className="text-xs font-bold text-primary-text uppercase tracking-wider mb-2.5">
          {t('COPY.PLANS_MODAL_CAPACITY_HEADING')}
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          <div>
            <label className={LIMIT_LABEL_CLS} htmlFor="subscription-plan-branches">{t('COPY.MAX_BRANCHES')}</label>
            <input
              id="subscription-plan-branches"
              type="number"
              min={1}
              max={10000}
              aria-invalid={Boolean(errors.branches)}
              aria-describedby={errors.branches ? 'subscription-plan-branches-error' : undefined}
              className={LIMIT_INPUT_CLS}
              {...register('branches', { valueAsNumber: true })}
              data-testid="superadmin-subscriptions-subscriptions-overview-subscription-plan-branches-8"
            />
            <FieldError id="subscription-plan-branches-error" message={errMsg('branches')} />
          </div>
          <div>
            <label className={LIMIT_LABEL_CLS} htmlFor="subscription-plan-admins">{t('COPY.PLANS_MODAL_MAX_ADMINS')}</label>
            <input
              id="subscription-plan-admins"
              type="number"
              min={1}
              max={1000}
              aria-invalid={Boolean(errors.adminUsers)}
              aria-describedby={errors.adminUsers ? 'subscription-plan-admins-error' : undefined}
              className={LIMIT_INPUT_CLS}
              {...register('adminUsers', { setValueAs: parseOptionalNumber })}
            />
            <FieldError id="subscription-plan-admins-error" message={errMsg('adminUsers')} />
          </div>
          <div>
            <label className={LIMIT_LABEL_CLS} htmlFor="subscription-plan-staff">{t('COPY.PLANS_MODAL_MAX_STAFF')}</label>
            <input
              id="subscription-plan-staff"
              type="number"
              min={1}
              max={5000}
              aria-invalid={Boolean(errors.staffUsers)}
              aria-describedby={errors.staffUsers ? 'subscription-plan-staff-error' : undefined}
              className={LIMIT_INPUT_CLS}
              {...register('staffUsers', { setValueAs: parseOptionalNumber })}
            />
            <FieldError id="subscription-plan-staff-error" message={errMsg('staffUsers')} />
          </div>
          <div>
            <label className={LIMIT_LABEL_CLS} htmlFor="subscription-plan-members">{t('COPY.MAX_MEMBERS')}</label>
            <input
              id="subscription-plan-members"
              type="number"
              min={1}
              max={10000000}
              aria-invalid={Boolean(errors.members)}
              aria-describedby={errors.members ? 'subscription-plan-members-error' : undefined}
              className={LIMIT_INPUT_CLS}
              {...register('members', { valueAsNumber: true })}
              data-testid="superadmin-subscriptions-subscriptions-overview-subscription-plan-members-9"
            />
            <FieldError id="subscription-plan-members-error" message={errMsg('members')} />
          </div>
          <div>
            <label className={LIMIT_LABEL_CLS} htmlFor="subscription-plan-seats">{t('COPY.PLANS_MODAL_MAX_SEATS')}</label>
            <input
              id="subscription-plan-seats"
              type="number"
              min={0}
              max={1000000}
              placeholder={t('COPY.PLANS_MODAL_UNLIMITED_PLACEHOLDER')}
              aria-invalid={Boolean(errors.seatLimit)}
              aria-describedby={errors.seatLimit ? 'subscription-plan-seats-error' : undefined}
              className={LIMIT_INPUT_CLS}
              {...register('seatLimit', { setValueAs: parseOptionalNumber })}
              data-testid="superadmin_plans_pricing_catalog-plan-seat-limit-input"
            />
            <FieldError id="subscription-plan-seats-error" message={errMsg('seatLimit')} />
          </div>
          <div>
            <label className={LIMIT_LABEL_CLS} htmlFor="subscription-plan-lockers">{t('COPY.PLANS_MODAL_MAX_LOCKERS')}</label>
            <input
              id="subscription-plan-lockers"
              type="number"
              min={0}
              max={1000000}
              placeholder={t('COPY.PLANS_MODAL_UNLIMITED_PLACEHOLDER')}
              aria-invalid={Boolean(errors.lockerLimit)}
              aria-describedby={errors.lockerLimit ? 'subscription-plan-lockers-error' : undefined}
              className={LIMIT_INPUT_CLS}
              {...register('lockerLimit', { setValueAs: parseOptionalNumber })}
              data-testid="superadmin_plans_pricing_catalog-plan-locker-limit-input"
            />
            <FieldError id="subscription-plan-lockers-error" message={errMsg('lockerLimit')} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className={LIMIT_LABEL_CLS} htmlFor="subscription-plan-storage">{t('COPY.PLANS_MODAL_STORAGE_LIMIT')}</label>
          <input
            id="subscription-plan-storage"
            type="text"
            maxLength={40}
            placeholder={t('COPY.PLANS_MODAL_STORAGE_PLACEHOLDER')}
            aria-invalid={Boolean(errors.storage)}
            aria-describedby={errors.storage ? 'subscription-plan-storage-error' : undefined}
            className={LIMIT_INPUT_CLS}
            {...register('storage')}
          />
          <FieldError id="subscription-plan-storage-error" message={errMsg('storage')} />
        </div>
        <div>
          <label className={LIMIT_LABEL_CLS} htmlFor="subscription-plan-sms">{t('COPY.PLANS_MODAL_SMS_CREDITS')}</label>
          <input
            id="subscription-plan-sms"
            type="number"
            min={0}
            max={1000000}
            aria-invalid={Boolean(errors.smsCredits)}
            aria-describedby={errors.smsCredits ? 'subscription-plan-sms-error' : undefined}
            className={LIMIT_INPUT_CLS}
            {...register('smsCredits', { setValueAs: parseOptionalNumber })}
          />
          <FieldError id="subscription-plan-sms-error" message={errMsg('smsCredits')} />
        </div>
        <div>
          <label className={LIMIT_LABEL_CLS} htmlFor="subscription-plan-whatsapp">{t('COPY.PLANS_MODAL_WA_CREDITS')}</label>
          <input
            id="subscription-plan-whatsapp"
            type="number"
            min={0}
            max={1000000}
            aria-invalid={Boolean(errors.whatsappCredits)}
            aria-describedby={errors.whatsappCredits ? 'subscription-plan-whatsapp-error' : undefined}
            className={LIMIT_INPUT_CLS}
            {...register('whatsappCredits', { setValueAs: parseOptionalNumber })}
          />
          <FieldError id="subscription-plan-whatsapp-error" message={errMsg('whatsappCredits')} />
        </div>
      </div>
    </div>
  );
}
