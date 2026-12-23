// RESPONSIBILITY: Own promo code validation quote state and locale-formatted feedback for New Subscription modal.
// DATA FLOW: NewModal -> useSuperadminSubscriptionsOverviewPromo -> validateSubscriptionPromotion API.
'use client';

import { useCallback, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { validateSubscriptionPromotion } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.api';
import type { SubscriptionOverviewPromotionQuoteDto } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/SuperadminSubscriptionsOverviewResponseSchema';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewFormatters';

export type SubscriptionPromoStatus = 'idle' | 'applying' | 'applied' | 'invalid';

export function useSuperadminSubscriptionsOverviewPromo(basePrice: number, planId?: string) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const locale = useLocale();
  const [appliedPromo, setAppliedPromo] = useState<SubscriptionOverviewPromotionQuoteDto | null>(null);
  const [promoStatus, setPromoStatus] = useState<SubscriptionPromoStatus>('idle');
  const [promoMessage, setPromoMessage] = useState<string | null>(null);

  const resetPromo = useCallback(() => {
    setAppliedPromo(null);
    setPromoStatus('idle');
    setPromoMessage(null);
  }, []);

  const applyPromo = useCallback(
    async (rawCode: string, onNormalized: (code: string) => void) => {
      const normalized = rawCode.trim().toUpperCase();
      if (!normalized) {
        resetPromo();
        return;
      }
      setPromoStatus('applying');
      setPromoMessage(null);
      try {
        const res = await validateSubscriptionPromotion(normalized, basePrice, planId);
        if (!res.success) {
          setAppliedPromo(null);
          setPromoStatus('invalid');
          setPromoMessage(t('COPY.PROMO_INVALID'));
          return;
        }
        const currency = res.data.currency || 'INR';
        setAppliedPromo(res.data);
        onNormalized(res.data.code);
        setPromoStatus('applied');
        setPromoMessage(
          t('COPY.PROMO_APPLIED_SUMMARY', {
            code: res.data.code,
            discount: formatSuperadminSubscriptionsMajorPreviewCurrency(res.data.computedDiscountRupees, currency, locale),
            finalAmount: formatSuperadminSubscriptionsMajorPreviewCurrency(res.data.finalAmountRupees, currency, locale),
          }),
        );
      } catch {
        setAppliedPromo(null);
        setPromoStatus('invalid');
        setPromoMessage(t('COPY.ERROR_NETWORK'));
      }
    },
    [basePrice, locale, planId, resetPromo, t],
  );

  const computedPromoDiscount = !appliedPromo || basePrice <= 0
    ? 0
    : appliedPromo.discountKind === 'PERCENT'
      ? Math.min(basePrice, Math.round((basePrice * (appliedPromo.discountPercent ?? 0)) / 100))
      : Math.min(basePrice, Math.round(Number(appliedPromo.discountAmountMinor ?? '0') / 100));

  const effectivePercent = !appliedPromo
    ? 0
    : appliedPromo.discountKind === 'PERCENT'
      ? (appliedPromo.discountPercent ?? 0)
      : basePrice > 0
        ? Math.round((computedPromoDiscount / basePrice) * 10000) / 100
        : 0;

  return {
    appliedPromo,
    promoStatus,
    promoMessage,
    computedPromoDiscount,
    effectivePercent,
    applyPromo,
    resetPromo,
  };
}
