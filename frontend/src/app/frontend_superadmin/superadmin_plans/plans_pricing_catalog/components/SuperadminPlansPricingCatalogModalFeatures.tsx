// RESPONSIBILITY: Render localized policy dropdowns, Free Trial Days input, and feature entitlement checkboxes.
// FLOW: Modal -> SuperadminPlansPricingCatalogModalFeatures -> RHF register/watch/setValue bindings.
'use client';

import type { FieldErrors, UseFormRegister, UseFormSetValue, UseFormWatch } from 'react-hook-form';
import type { SuperadminSubscriptionPlanFormValues } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';

interface SuperadminPlansPricingCatalogModalFeaturesProps {
  register: UseFormRegister<SuperadminSubscriptionPlanFormValues>;
  watch: UseFormWatch<SuperadminSubscriptionPlanFormValues>;
  setValue: UseFormSetValue<SuperadminSubscriptionPlanFormValues>;
  errors: FieldErrors<SuperadminSubscriptionPlanFormValues>;
  translateValidationMessage: (msg?: string) => string;
  t: (key: string) => string;
}

const SELECT_CLS =
  'min-h-11 w-full rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';
const CHECK_CARD_CLS =
  'flex min-h-11 items-center gap-2 p-2.5 rounded-lg bg-surface border border-border cursor-pointer';
const parseOptionalNumber = (v: string) => (v === '' || v == null ? undefined : Number(v));

export default function SuperadminPlansPricingCatalogModalFeatures({
  register,
  watch,
  setValue,
  errors,
  translateValidationMessage,
  t,
}: SuperadminPlansPricingCatalogModalFeaturesProps) {
  const freeTrialChecked = Boolean(watch('freeTrial'));
  const trialError = errors.trialDays?.message
    ? translateValidationMessage(String(errors.trialDays.message))
    : undefined;

  return (
    <div className="pt-2 border-t border-border space-y-3">
      <h4 className="text-xs font-bold text-primary-text uppercase tracking-wider">
        {t('COPY.PLANS_MODAL_POLICIES_HEADING')}
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="subscription-plan-backup" className="block text-xs font-semibold text-text-secondary mb-1">
            {t('COPY.PLANS_MODAL_BACKUP_POLICY')}
          </label>
          <select id="subscription-plan-backup" className={SELECT_CLS} {...register('backupPolicy')}>
            <option value="Daily">{t('COPY.PLANS_BACKUP_DAILY')}</option>
            <option value="Weekly">{t('COPY.PLANS_BACKUP_WEEKLY')}</option>
            <option value="Realtime">{t('COPY.PLANS_BACKUP_REALTIME')}</option>
          </select>
        </div>
        <div>
          <label htmlFor="subscription-plan-support" className="block text-xs font-semibold text-text-secondary mb-1">
            {t('COPY.PLANS_MODAL_SUPPORT_LEVEL')}
          </label>
          <select id="subscription-plan-support" className={SELECT_CLS} {...register('supportLevel')}>
            <option value="Standard">{t('COPY.PLANS_SUPPORT_STANDARD')}</option>
            <option value="Priority">{t('COPY.PLANS_SUPPORT_PRIORITY')}</option>
            <option value="Dedicated 24/7">{t('COPY.PLANS_SUPPORT_DEDICATED')}</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
        <label className={CHECK_CARD_CLS}>
          <input type="checkbox" className="h-4 w-4 rounded accent-primary" {...register('apiAccess')} />
          <span className="text-text-primary">{t('COPY.PLANS_BADGE_API_ACCESS')}</span>
        </label>
        <label className={CHECK_CARD_CLS}>
          <input type="checkbox" className="h-4 w-4 rounded accent-primary" {...register('exportAccess')} />
          <span className="text-text-primary">{t('COPY.PLANS_BADGE_DATA_EXPORT')}</span>
        </label>
        <label className={CHECK_CARD_CLS}>
          <input type="checkbox" className="h-4 w-4 rounded accent-primary" {...register('advancedReports')} />
          <span className="text-text-primary">{t('COPY.PLANS_BADGE_ADV_REPORTS')}</span>
        </label>
        <label className={CHECK_CARD_CLS}>
          <input
            type="checkbox"
            className="h-4 w-4 rounded accent-primary"
            {...register('freeTrial', {
              onChange: (e: { target?: { checked?: boolean } }) => {
                const checked = Boolean(e?.target?.checked);
                if (checked) {
                  const cur = watch('trialDays');
                  if (!cur || cur < 1) setValue('trialDays', 14, { shouldDirty: true, shouldValidate: true });
                } else {
                  setValue('trialDays', 0, { shouldDirty: true, shouldValidate: true });
                }
              },
            })}
            data-testid="superadmin_plans_pricing_catalog-free-trial-checkbox"
          />
          <span className="text-text-primary">{t('COPY.PLANS_MODAL_FREE_TRIAL')}</span>
        </label>
        <label className={CHECK_CARD_CLS}>
          <input type="checkbox" className="h-4 w-4 rounded accent-primary" {...register('isPopular')} />
          <span className="text-text-primary">{t('COPY.PLANS_MODAL_MOST_POPULAR')}</span>
        </label>
        <label className={CHECK_CARD_CLS}>
          <input type="checkbox" className="h-4 w-4 rounded accent-primary" {...register('active')} />
          <span className="text-text-primary">{t('COPY.PLANS_MODAL_ACTIVE_PLAN')}</span>
        </label>
      </div>

      {freeTrialChecked && (
        <div className="max-w-xs">
          <label htmlFor="subscription-plan-trial-days" className="block text-xs font-semibold text-text-secondary mb-1">
            {t('COPY.PLANS_MODAL_TRIAL_DAYS')}
          </label>
          <input
            id="subscription-plan-trial-days"
            type="number"
            min={1}
            max={90}
            aria-invalid={Boolean(errors.trialDays)}
            aria-describedby={errors.trialDays ? 'subscription-plan-trial-days-error' : undefined}
            className={SELECT_CLS}
            {...register('trialDays', { setValueAs: parseOptionalNumber })}
            data-testid="superadmin_plans_pricing_catalog-trial-days-input"
          />
          {trialError && (
            <p id="subscription-plan-trial-days-error" role="alert" className="mt-1 text-xs text-danger-text">
              {trialError}
            </p>
          )}
        </div>
      )}

      <p className="text-xs text-text-secondary">
        {t('COPY.PLANS_MODAL_METADATA_NOTE')}
      </p>
    </div>
  );
}
