// RESPONSIBILITY: Render coupon/promo input, apply/remove controls, and status feedback for New Subscription modal.
'use client';

import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SubscriptionPromoStatus } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewPromo';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/superadmin_subscriptions_overview.schema';

interface SuperadminSubscriptionsOverviewPromoFieldProps {
  couponCode: string;
  appliedCode?: string | null;
  promoStatus: SubscriptionPromoStatus;
  promoMessage: string | null;
  onChangeCode: (value: string) => void;
  onApply: () => void;
  onClear: () => void;
}

export default function SuperadminSubscriptionsOverviewPromoField({
  couponCode,
  appliedCode,
  promoStatus,
  promoMessage,
  onChangeCode,
  onApply,
  onClear,
}: SuperadminSubscriptionsOverviewPromoFieldProps) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');

  return (
    <div>
      <label htmlFor="new-sub-coupon" className="block font-semibold text-text-primary mb-1">
        {t('COPY.NEW_MODAL_COUPON_LABEL')}
      </label>
      <div className="flex items-center gap-2">
        <input
          id="new-sub-coupon"
          maxLength={SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_COUPON_CODE_LENGTH}
          type="text"
          placeholder={t('COPY.NEW_MODAL_COUPON_PLACEHOLDER')}
          value={couponCode}
          onChange={(e) => onChangeCode(e.target.value)}
          className="w-full min-w-0 min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-text-primary uppercase focus:outline-none focus:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring"
        />
        <button
          type="button"
          onClick={onApply}
          disabled={promoStatus === 'applying' || !couponCode.trim()}
          className="shrink-0 min-h-11 min-w-16 rounded-xl border border-primary-border bg-primary-subtle px-3 py-2 text-xs font-semibold text-primary-text hover:bg-surface-hover disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          {promoStatus === 'applying' ? (
            <Loader2 size={14} className="mx-auto motion-safe:animate-spin" aria-hidden="true" />
          ) : appliedCode ? (
            t('COPY.PROMO_REAPPLY')
          ) : (
            t('COPY.PROMO_APPLY')
          )}
        </button>
        {appliedCode && (
          <button
            type="button"
            onClick={onClear}
            className="shrink-0 min-h-11 rounded-xl border border-border bg-surface px-2.5 py-2 text-xs font-semibold text-text-secondary hover:text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {t('COPY.PROMO_REMOVE')}
          </button>
        )}
      </div>
      {promoMessage && (
        <p
          role="status"
          className={`mt-1 text-xs font-medium ${promoStatus === 'applied' ? 'text-success-text' : promoStatus === 'invalid' ? 'text-danger-text' : 'text-text-secondary'}`}
        >
          {promoMessage}
        </p>
      )}
    </div>
  );
}
