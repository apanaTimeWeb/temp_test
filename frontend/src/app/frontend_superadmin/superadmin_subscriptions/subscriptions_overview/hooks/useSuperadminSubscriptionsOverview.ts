// RESPONSIBILITY: Own subscription list hydration, lifecycle mutations, filtering, and modal state for subscriptions overview.
// DATA FLOW: API (fetchSubscriptionsOverview/createSubscription/applySubscriptionAction) -> useSuperadminSubscriptionsOverview -> SuperadminSubscriptionsOverviewPageClient.
'use client';

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { createIdempotencyKey } from '@/lib/api';
import {
  fetchSubscriptionsOverview,
  fetchSubscriptionPlansCatalog,
  createSubscription,
  applySubscriptionAction,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.api';
import { toast } from 'sonner';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import {
  buildSubscriptionActionPayload,
  buildSubscriptionCreatePayload,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewPayloads';

/**
 * @description Manages tenant subscription records, lifecycle updates, provisioning, and filters.
 */
export function useSuperadminSubscriptionsOverview() {
  const [subscribers, setSubscribers] = useState<SuperadminSubscriptionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedSub, setSelectedSub] = useState<SuperadminSubscriptionRecord | null>(null);
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [planCatalog, setPlanCatalog] = useState<Array<{ name: string; price: number; branches: number }>>([]);
  const [plansLoading, setPlansLoading] = useState(false);
  const actionKeyRef = useRef<string | null>(null);
  const createKeyRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMessage(null);
    void fetchSubscriptionsOverview()
      .then((res) => {
        if (res && typeof res === 'object' && 'success' in res && res.success === false) {
          throw new Error(res.message || 'Failed to load subscriptions');
        }
        const items = extractSuperadminArray(res);
        if (!items) {
          throw new Error('Failed to load subscriptions');
        }
        if (active) {
          setSubscribers(items as SuperadminSubscriptionRecord[]);
        }
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : 'Failed to load subscriptions';
        if (active) setErrorMessage(msg);
        toast.error(msg, { id: 'superadmin-subscriptions-load-error' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isNewModalOpen) return;
    let active = true;
    setPlansLoading(true);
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
            const branches = Number(rec.maxBranches ?? rec.branchLimit ?? rec.branches ?? 1);
            return {
              name,
              price: Number.isFinite(price) ? price : 0,
              branches: Number.isFinite(branches) && branches > 0 ? branches : 1,
            };
          })
          .filter((p): p is { name: string; price: number; branches: number } => p !== null);
        setPlanCatalog(mapped);
      })
      .catch(() => {
        if (active) setPlanCatalog([]);
      })
      .finally(() => {
        if (active) setPlansLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isNewModalOpen]);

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
    const key = actionKeyRef.current ?? createIdempotencyKey();
    actionKeyRef.current = key;
    const actionPayload = buildSubscriptionActionPayload(updated);
    void applySubscriptionAction(actionPayload, key)
      .then((res) => {
        if (!res.success) throw new Error(res.message || 'Failed to update subscription');
        actionKeyRef.current = null;
        showToast(`Updated subscription lifecycle for ${updated.tenant}`);
        return fetchSubscriptionsOverview().then((listRes) => {
          const items = extractSuperadminArray(listRes);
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
    const key = createKeyRef.current ?? createIdempotencyKey();
    createKeyRef.current = key;
    const createPayload = buildSubscriptionCreatePayload(newSub);
    void createSubscription(createPayload, key)
      .then((res) => {
        if (!res.success) throw new Error(res.message || 'Failed to provision subscription');
        createKeyRef.current = null;
        showToast(`Provisioned new subscription for ${newSub.tenant}`);
        return fetchSubscriptionsOverview().then((listRes) => {
          const items = extractSuperadminArray(listRes);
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
    subscribers, loading, errorMessage, filteredSubscribers, searchQuery, setSearchQuery, statusFilter, setStatusFilter,
    selectedSub, isActionModalOpen, setIsActionModalOpen, isNewModalOpen, setIsNewModalOpen,
    isHistoryModalOpen, setIsHistoryModalOpen, planCatalog, plansLoading, showToast,
    handleOpenAction, handleOpenHistory, handleSaveAction, handleCreateSubscription,
  };
}
