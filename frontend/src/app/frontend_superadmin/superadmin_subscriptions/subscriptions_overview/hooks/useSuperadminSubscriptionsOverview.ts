// RESPONSIBILITY: Own subscription list hydration, lifecycle mutations, filtering, and modal state for subscriptions overview.
// DATA FLOW: API (fetchSubscriptionsOverview/createSubscription/applySubscriptionAction) -> useSuperadminSubscriptionsOverview -> SuperadminSubscriptionsOverviewPageClient.
'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { createIdempotencyKey } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import {
  fetchSubscriptionsOverview,
  createSubscription,
  applySubscriptionAction,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.api';
import { toast } from 'sonner';
import { SUPERADMIN_SUBSCRIPTIONS_SAMPLE_SUBSCRIBERS } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/mocks/fixtures/SuperadminSubscriptionsOverviewMockFixtures';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';

const STATUS_LABEL_MAP: Record<string, string> = {
  ACTIVE: 'Active',
  TRIAL: 'Trial',
  PAST_DUE: 'Past Due',
  GRACE_PERIOD: 'Grace Period',
  SUSPENDED: 'Suspended',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
};

/**
 * @description Manages tenant subscription records, lifecycle updates, provisioning, and filters.
 */
export function useSuperadminSubscriptionsOverview() {
  const [subscribers, setSubscribers] = useState<SuperadminSubscriptionRecord[]>(() =>
    isFrontendDemoModeEnabled() ? [...SUPERADMIN_SUBSCRIPTIONS_SAMPLE_SUBSCRIBERS] : [],
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedSub, setSelectedSub] = useState<SuperadminSubscriptionRecord | null>(null);
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchSubscriptionsOverview()
      .then((res) => {
        const items = extractSuperadminArray(res);
        if (active && items) {
          setSubscribers(items as SuperadminSubscriptionRecord[]);
        }
      })
      .catch((err) => {
        if (!isFrontendDemoModeEnabled()) {
          toast.error(err instanceof Error ? err.message : 'Failed to load subscriptions', {
            id: 'superadmin-subscriptions-load-error',
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    toast.message(msg, { id: 'superadmin:superadmin_subscriptions:SuperadminSubscriptionsOverviewPageClient:feedback' });
  }, []);

  const handleOpenAction = useCallback((sub: SuperadminSubscriptionRecord) => {
    setSelectedSub(sub);
    setIsActionModalOpen(true);
  }, []);

  const handleOpenHistory = useCallback((sub: SuperadminSubscriptionRecord) => {
    setSelectedSub(sub);
    setIsHistoryModalOpen(true);
  }, []);

  const handleSaveAction = useCallback((updated: SuperadminSubscriptionRecord) => {
    setSubscribers((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    setIsActionModalOpen(false);
    const rawStatus = String(updated.status ?? 'Active');
    const normalizedStatus = STATUS_LABEL_MAP[rawStatus.toUpperCase()] ?? rawStatus;
    const rawCycle = String(updated.cycle ?? 'Monthly');
    const normalizedCycle = rawCycle.toLowerCase() === 'yearly' ? 'Yearly' : 'Monthly';
    const actionPayload: Record<string, unknown> = {
      subscriptionId: updated.id,
      plan: updated.plan || 'Starter',
      cycle: normalizedCycle,
      mrr: Math.max(0, Number(updated.mrr) || 0),
      status: normalizedStatus,
      gracePeriodDays: Math.min(60, Math.max(0, Math.round(Number(updated.gracePeriodDays) || 0))),
      autoRenewal: Boolean(updated.autoRenewal),
      ...(typeof updated.discountPercent === 'number'
        ? { discountPercent: Math.min(100, Math.max(0, updated.discountPercent)) }
        : {}),
    };
    void applySubscriptionAction(actionPayload, createIdempotencyKey())
      .then(() => {
        showToast(`Updated subscription lifecycle for ${updated.tenant}`);
        return fetchSubscriptionsOverview().then((res) => {
          const items = extractSuperadminArray(res);
          if (items) setSubscribers(items as SuperadminSubscriptionRecord[]);
        });
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : 'Failed to update subscription', {
          id: `superadmin-subscription-update-error:${updated.id}`,
        });
        void fetchSubscriptionsOverview().then((res) => {
          const items = extractSuperadminArray(res);
          if (items) setSubscribers(items as SuperadminSubscriptionRecord[]);
        });
      });
  }, [showToast]);

  const handleCreateSubscription = useCallback((newSub: SuperadminSubscriptionRecord) => {
    setSubscribers((prev) => [newSub, ...prev]);
    const createPayload = {
      tenant: newSub.tenant,
      email: newSub.email || 'billing@libraryos.io',
      plan: newSub.plan,
      cycle: newSub.cycle === 'Yearly' ? 'Yearly' : 'Monthly',
      customPrice: Math.max(0, Number(newSub.mrr) || 0),
      branchesCount: Math.max(1, Number(newSub.branchesCount) || 1),
      isTrial: newSub.status === 'Trial',
    };
    void createSubscription(createPayload, createIdempotencyKey())
      .then(() => {
        showToast(`Provisioned new subscription for ${newSub.tenant}`);
        return fetchSubscriptionsOverview().then((res) => {
          const items = extractSuperadminArray(res);
          if (items) setSubscribers(items as SuperadminSubscriptionRecord[]);
        });
      })
      .catch((err) => {
        setSubscribers((prev) => prev.filter((s) => s.id !== newSub.id));
        toast.error(err instanceof Error ? err.message : 'Failed to provision subscription', {
          id: 'superadmin-subscription-create-error',
        });
      });
  }, [showToast]);

  const filteredSubscribers = useMemo(() => {
    return subscribers.filter((s) => {
      if (statusFilter !== 'all' && s.status.toLowerCase() !== statusFilter.toLowerCase()) return false;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        s.tenant.toLowerCase().includes(q) ||
        s.plan.toLowerCase().includes(q) ||
        (s.email && s.email.toLowerCase().includes(q)) ||
        (s.phone && s.phone.includes(q))
      );
    });
  }, [subscribers, statusFilter, searchQuery]);

  return {
    subscribers, filteredSubscribers, searchQuery, setSearchQuery, statusFilter, setStatusFilter,
    selectedSub, isActionModalOpen, setIsActionModalOpen, isNewModalOpen, setIsNewModalOpen,
    isHistoryModalOpen, setIsHistoryModalOpen, showToast,
    handleOpenAction, handleOpenHistory, handleSaveAction, handleCreateSubscription,
  };
}
