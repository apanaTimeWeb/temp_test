// RESPONSIBILITY: Render localized capacity, storage, and messaging credit inputs for the pricing plan modal.
// FLOW: Modal -> SuperadminPlansPricingCatalogModalLimits -> RHF register bindings.
'use client';

import type { UseFormRegister } from 'react-hook-form';
import type { SuperadminSubscriptionPlanFormValues } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';

interface SuperadminPlansPricingCatalogModalLimitsProps {
  register: UseFormRegister<SuperadminSubscriptionPlanFormValues>;
  t: (key: string) => string;
}

const LIMIT_INPUT_CLS =
  'min-h-11 w-full rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';
const LIMIT_LABEL_CLS = 'block text-xs font-semibold text-text-secondary mb-1';
const parseOptionalNumber = (v: string) => (v === '' || v == null ? undefined : Number(v));

export default function SuperadminPlansPricingCatalogModalLimits({
  register,
  t,
}: SuperadminPlansPricingCatalogModalLimitsProps) {
  return (
    <div className="space-y-3.5">
      <div className="pt-2 border-t border-border">
        <h4 className="text-xs font-bold text-primary-text uppercase tracking-wider mb-2.5">
          {t('COPY.PLANS_MODAL_CAPACITY_HEADING')}
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className={LIMIT_LABEL_CLS} htmlFor="subscription-plan-branches">{t('COPY.MAX_BRANCHES')}</label>
            <input
              id="subscription-plan-branches"
              type="number"
              min={1}
              max={10000}
              className={LIMIT_INPUT_CLS}
              {...register('branches', { valueAsNumber: true })}
              data-testid="superadmin-subscriptions-subscriptions-overview-subscription-plan-branches-8"
            />
          </div>
          <div>
            <label className={LIMIT_LABEL_CLS} htmlFor="subscription-plan-admins">{t('COPY.PLANS_MODAL_MAX_ADMINS')}</label>
            <input
              id="subscription-plan-admins"
              type="number"
              min={1}
              max={1000}
              className={LIMIT_INPUT_CLS}
              {...register('adminUsers', { setValueAs: parseOptionalNumber })}
            />
          </div>
          <div>
            <label className={LIMIT_LABEL_CLS} htmlFor="subscription-plan-staff">{t('COPY.PLANS_MODAL_MAX_STAFF')}</label>
            <input
              id="subscription-plan-staff"
              type="number"
              min={1}
              max={5000}
              className={LIMIT_INPUT_CLS}
              {...register('staffUsers', { setValueAs: parseOptionalNumber })}
            />
          </div>
          <div>
            <label className={LIMIT_LABEL_CLS} htmlFor="subscription-plan-members">{t('COPY.MAX_MEMBERS')}</label>
            <input
              id="subscription-plan-members"
              type="number"
              min={1}
              max={10000000}
              className={LIMIT_INPUT_CLS}
              {...register('members', { valueAsNumber: true })}
              data-testid="superadmin-subscriptions-subscriptions-overview-subscription-plan-members-9"
            />
          </div>
          <div>
            <label className={LIMIT_LABEL_CLS} htmlFor="subscription-plan-seats">{t('COPY.PLANS_MODAL_MAX_SEATS')}</label>
            <input
              id="subscription-plan-seats"
              type="number"
              min={0}
              max={1000000}
              placeholder={t('COPY.PLANS_MODAL_UNLIMITED_PLACEHOLDER')}
              className={LIMIT_INPUT_CLS}
              {...register('seatLimit', { setValueAs: parseOptionalNumber })}
              data-testid="superadmin_plans_pricing_catalog-plan-seat-limit-input"
            />
          </div>
          <div>
            <label className={LIMIT_LABEL_CLS} htmlFor="subscription-plan-lockers">{t('COPY.PLANS_MODAL_MAX_LOCKERS')}</label>
            <input
              id="subscription-plan-lockers"
              type="number"
              min={0}
              max={1000000}
              placeholder={t('COPY.PLANS_MODAL_UNLIMITED_PLACEHOLDER')}
              className={LIMIT_INPUT_CLS}
              {...register('lockerLimit', { setValueAs: parseOptionalNumber })}
              data-testid="superadmin_plans_pricing_catalog-plan-locker-limit-input"
            />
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
            className={LIMIT_INPUT_CLS}
            {...register('storage')}
          />
        </div>
        <div>
          <label className={LIMIT_LABEL_CLS} htmlFor="subscription-plan-sms">{t('COPY.PLANS_MODAL_SMS_CREDITS')}</label>
          <input
            id="subscription-plan-sms"
            type="number"
            min={0}
            max={1000000}
            className={LIMIT_INPUT_CLS}
            {...register('smsCredits', { setValueAs: parseOptionalNumber })}
          />
        </div>
        <div>
          <label className={LIMIT_LABEL_CLS} htmlFor="subscription-plan-whatsapp">{t('COPY.PLANS_MODAL_WA_CREDITS')}</label>
          <input
            id="subscription-plan-whatsapp"
            type="number"
            min={0}
            max={1000000}
            className={LIMIT_INPUT_CLS}
            {...register('whatsappCredits', { setValueAs: parseOptionalNumber })}
          />
        </div>
      </div>
    </div>
  );
}
