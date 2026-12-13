'use client';

import type { UseFormRegister } from 'react-hook-form';
import type { SuperadminSubscriptionPlanFormValues } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';

interface SuperadminPlansPricingCatalogModalLimitsProps {
  register: UseFormRegister<SuperadminSubscriptionPlanFormValues>;
  t: (key: string) => string;
}

const LIMIT_INPUT_CLS =
  'w-full rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring';
const LIMIT_LABEL_CLS = 'block text-xs font-semibold text-text-secondary mb-1';

export default function SuperadminPlansPricingCatalogModalLimits({
  register,
  t,
}: SuperadminPlansPricingCatalogModalLimitsProps) {
  return (
    <div className="space-y-3.5">
      {/* Branch, User & Member Limits */}
      <div className="pt-2 border-t border-border">
        <h4 className="text-xs font-bold text-primary-text uppercase tracking-wider mb-2.5">Capacity & Entitlements</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className={LIMIT_LABEL_CLS} htmlFor="subscription-plan-branches">
              {t('COPY.MAX_BRANCHES')}
            </label>
            <input maxLength={30}
              id="subscription-plan-branches"
              type="number"
              min={1}
              className={LIMIT_INPUT_CLS}
              {...register('branches', { valueAsNumber: true })}
              data-testid="superadmin-subscriptions-subscriptions-overview-subscription-plan-branches-8"
            />
          </div>
          <div>
            <label className={LIMIT_LABEL_CLS}>Max Admins</label>
            <input maxLength={100}
              type="number"
              min={1}
              className={LIMIT_INPUT_CLS}
              {...register('adminUsers', { valueAsNumber: true })}
            />
          </div>
          <div>
            <label className={LIMIT_LABEL_CLS}>Max Staff</label>
            <input maxLength={100}
              type="number"
              min={1}
              className={LIMIT_INPUT_CLS}
              {...register('staffUsers', { valueAsNumber: true })}
            />
          </div>
          <div>
            <label className={LIMIT_LABEL_CLS} htmlFor="subscription-plan-members">
              {t('COPY.MAX_MEMBERS')}
            </label>
            <input maxLength={30}
              id="subscription-plan-members"
              type="number"
              min={1}
              className={LIMIT_INPUT_CLS}
              {...register('members', { valueAsNumber: true })}
              data-testid="superadmin-subscriptions-subscriptions-overview-subscription-plan-members-9"
            />
          </div>
        </div>
      </div>

      {/* Storage & Messaging */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className={LIMIT_LABEL_CLS}>Storage Limit</label>
          <input maxLength={100}
            type="text"
            placeholder="e.g. 25 GB"
            className={LIMIT_INPUT_CLS}
            {...register('storage')}
          />
        </div>
        <div>
          <label className={LIMIT_LABEL_CLS}>SMS Credits / mo</label>
          <input maxLength={100}
            type="number"
            min={0}
            className={LIMIT_INPUT_CLS}
            {...register('smsCredits', { valueAsNumber: true })}
          />
        </div>
        <div>
          <label className={LIMIT_LABEL_CLS}>WhatsApp Credits / mo</label>
          <input maxLength={100}
            type="number"
            min={0}
            className={LIMIT_INPUT_CLS}
            {...register('whatsappCredits', { valueAsNumber: true })}
          />
        </div>
      </div>
    </div>
  );
}
