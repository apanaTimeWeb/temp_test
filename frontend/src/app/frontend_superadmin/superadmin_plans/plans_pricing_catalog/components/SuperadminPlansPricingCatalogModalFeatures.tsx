// RESPONSIBILITY: Render localized policy dropdowns and feature entitlement checkboxes for the pricing plan modal.
// FLOW: Modal -> SuperadminPlansPricingCatalogModalFeatures -> RHF register bindings.
'use client';

import type { UseFormRegister } from 'react-hook-form';
import type { SuperadminSubscriptionPlanFormValues } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';

interface SuperadminPlansPricingCatalogModalFeaturesProps {
  register: UseFormRegister<SuperadminSubscriptionPlanFormValues>;
  t: (key: string) => string;
}

const SELECT_CLS =
  'min-h-11 w-full rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';
const CHECK_CARD_CLS =
  'flex min-h-11 items-center gap-2 p-2.5 rounded-lg bg-surface border border-border cursor-pointer';

export default function SuperadminPlansPricingCatalogModalFeatures({
  register,
  t,
}: SuperadminPlansPricingCatalogModalFeaturesProps) {
  return (
    <div className="pt-2 border-t border-border">
      <h4 className="text-xs font-bold text-primary-text uppercase tracking-wider mb-2.5">
        {t('COPY.PLANS_MODAL_POLICIES_HEADING')}
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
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
          <input type="checkbox" className="h-4 w-4 rounded accent-primary" {...register('freeTrial')} />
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
    </div>
  );
}
