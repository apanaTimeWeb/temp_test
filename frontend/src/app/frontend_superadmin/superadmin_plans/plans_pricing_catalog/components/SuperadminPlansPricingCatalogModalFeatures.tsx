'use client';

import type { UseFormRegister } from 'react-hook-form';
import type { SuperadminSubscriptionPlanFormValues } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';

interface SuperadminPlansPricingCatalogModalFeaturesProps {
  register: UseFormRegister<SuperadminSubscriptionPlanFormValues>;
}

const SELECT_CLS =
  'w-full rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring';
const CHECK_CARD_CLS =
  'flex items-center gap-2 p-2 rounded-lg bg-surface border border-border cursor-pointer';

export default function SuperadminPlansPricingCatalogModalFeatures({
  register,
}: SuperadminPlansPricingCatalogModalFeaturesProps) {
  return (
    <div className="pt-2 border-t border-border">
      <h4 className="text-xs font-bold text-primary-text uppercase tracking-wider mb-2.5">Policies & Advanced Features</h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Backup Policy</label>
          <select className={SELECT_CLS} {...register('backupPolicy')}>
            <option value="Daily">Daily Automated Backup</option>
            <option value="Weekly">Weekly Backup</option>
            <option value="Realtime">Real-time Continuous Replication</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Support Level</label>
          <select className={SELECT_CLS} {...register('supportLevel')}>
            <option value="Standard">Standard (Email 24-48h)</option>
            <option value="Priority">Priority (Chat + 12h SLA)</option>
            <option value="Dedicated 24/7">Dedicated 24/7 Account Manager</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
        <label className={CHECK_CARD_CLS}>
          <input type="checkbox" className="rounded text-primary" {...register('apiAccess')} />
          <span className="text-text-primary">API Access</span>
        </label>
        <label className={CHECK_CARD_CLS}>
          <input type="checkbox" className="rounded text-primary" {...register('exportAccess')} />
          <span className="text-text-primary">Data Export</span>
        </label>
        <label className={CHECK_CARD_CLS}>
          <input type="checkbox" className="rounded text-primary" {...register('advancedReports')} />
          <span className="text-text-primary">Adv Reports</span>
        </label>
        <label className={CHECK_CARD_CLS}>
          <input type="checkbox" className="rounded text-primary" {...register('freeTrial')} />
          <span className="text-text-primary">Free Trial</span>
        </label>
        <label className={CHECK_CARD_CLS}>
          <input type="checkbox" className="rounded text-primary" {...register('isPopular')} />
          <span className="text-text-primary">Most Popular Tier</span>
        </label>
        <label className={CHECK_CARD_CLS}>
          <input type="checkbox" className="rounded text-primary" {...register('active')} />
          <span className="text-text-primary">Active Plan</span>
        </label>
      </div>
    </div>
  );
}
