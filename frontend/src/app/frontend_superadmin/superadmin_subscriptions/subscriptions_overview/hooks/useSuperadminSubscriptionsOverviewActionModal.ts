'use client';

// DATA FLOW: Subscription Action Modal form state + plan catalog sync -> ActionModal component.
import { useState, useEffect, type FormEvent } from 'react';
import type {
  SuperadminSubscriptionRecord,
  SuperadminSubscriptionPaymentStatus,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import { fetchSubscriptionPlansCatalog } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';

interface UseSubscriptionActionModalParams {
  subscription: SuperadminSubscriptionRecord | null;
  isOpen: boolean;
  onSave: (updated: SuperadminSubscriptionRecord) => void;
}

export function useSuperadminSubscriptionsOverviewActionModal({
  subscription,
  isOpen,
  onSave,
}: UseSubscriptionActionModalParams) {
  const [selectedPlan, setSelectedPlan] = useState('Professional');
  const [status, setStatus] = useState<SuperadminSubscriptionPaymentStatus>('Active');
  const [cycle, setCycle] = useState<'Monthly' | 'Yearly'>('Monthly');
  const [autoRenewal, setAutoRenewal] = useState(true);
  const [gracePeriodDays, setGracePeriodDays] = useState(7);
  const [customPrice, setCustomPrice] = useState(2999);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [renewalDate, setRenewalDate] = useState('2026-12-01');
  const [planCatalog, setPlanCatalog] = useState<Array<{ name: string; price: number }>>([]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    void fetchSubscriptionPlansCatalog()
      .then((res) => {
        if (!active) return;
        const raw = extractSuperadminArray(res) ?? [];
        const mapped = raw
          .map((item) => {
            const rec = (item ?? {}) as Record<string, unknown>;
            const name = String(rec.name ?? rec.planName ?? rec.title ?? '').trim();
            if (!name) return null;
            const price =
              typeof rec.monthlyPriceMinor === 'number'
                ? Math.round(rec.monthlyPriceMinor / 100)
                : Number(rec.monthlyPrice ?? rec.price ?? 0);
            return { name, price: Number.isFinite(price) ? price : 0 };
          })
          .filter((p): p is { name: string; price: number } => p !== null);
        setPlanCatalog(mapped);
      })
      .catch(() => {
        if (active) setPlanCatalog([]);
      });
    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (subscription) {
      setSelectedPlan(subscription.plan);
      setStatus(subscription.status);
      setCycle(subscription.cycle);
      setAutoRenewal(subscription.autoRenewal ?? true);
      setGracePeriodDays(subscription.gracePeriodDays ?? 7);
      setCustomPrice(subscription.customPrice ?? subscription.mrr);
      setDiscountPercent(subscription.discountPercent ?? 0);
      setRenewalDate(subscription.renewalDate || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]);
    }
  }, [subscription]);

  const handleExtendDays = (days: number) => {
    const base = new Date(renewalDate || Date.now());
    base.setDate(base.getDate() + days);
    setRenewalDate(base.toISOString().split('T')[0]);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!subscription) return;
    const isUp = selectedPlan === 'Enterprise' && subscription.plan !== 'Enterprise';
    const isDown = selectedPlan === 'Starter' && subscription.plan !== 'Starter';
    const actionLabel = isUp
      ? 'Plan Upgraded'
      : isDown
        ? 'Plan Downgraded'
        : status !== subscription.status
          ? `Status Changed to ${status}`
          : 'Manual Adjustment';

    onSave({
      ...subscription,
      plan: selectedPlan,
      status,
      cycle,
      mrr: Number(customPrice),
      autoRenewal,
      gracePeriodDays: Number(gracePeriodDays),
      discountPercent: Number(discountPercent),
      customPrice: Number(customPrice),
      renewalDate,
      history: [
        ...(subscription.history || []),
        {
          id: `h-${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
          action: `${actionLabel} (${selectedPlan})`,
          note: `Status: ${status}, Renewal: ${renewalDate}, MRR: ₹${customPrice}, Discount: ${discountPercent}%, Grace: ${gracePeriodDays}d`,
          actor: 'SuperAdmin',
        },
      ],
    });
  };

  return {
    selectedPlan,
    setSelectedPlan,
    status,
    setStatus,
    cycle,
    setCycle,
    autoRenewal,
    setAutoRenewal,
    gracePeriodDays,
    setGracePeriodDays,
    customPrice,
    setCustomPrice,
    discountPercent,
    setDiscountPercent,
    renewalDate,
    setRenewalDate,
    planCatalog,
    handleExtendDays,
    handleSubmit,
  };
}
