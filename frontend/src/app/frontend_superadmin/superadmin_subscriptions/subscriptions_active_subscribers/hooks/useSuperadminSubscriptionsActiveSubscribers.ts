// RESPONSIBILITY: Own active subscribers list hydration via TanStack Query v5, search/filter state, and bulk WhatsApp modal state.
// DATA FLOW: API (fetchActiveSubscribers) -> TanStack Query -> useSuperadminSubscriptionsActiveSubscribers -> SuperadminSubscriptionsActiveSubscribersPageClient.
'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { fetchActiveSubscribers } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/api/superadmin_subscriptions_active_subscribers.api';
import { SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/api/superadmin_subscriptions_active_subscribers.query_keys';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/types/SuperadminSubscriptionsActiveSubscribersTypes';

/**
 * @description Manages active subscribers fetching, multi-filter state, and bulk messaging dialog state.
 */
export function useSuperadminSubscriptionsActiveSubscribers() {
  const [searchQuery, setSearchQuery] = useState('');
  const [planFilter, setPlanFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [cycleFilter, setCycleFilter] = useState('all');
  const [isBulkWhatsAppOpen, setIsBulkWhatsAppOpen] = useState(false);

  const subscribersQuery = useQuery({
    queryKey: SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_QUERY_KEYS.list({}),
    queryFn: async () => {
      const res = await fetchActiveSubscribers();
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        throw new Error(res.message || 'Failed to load active subscribers');
      }
      const items = extractSuperadminArray(res);
      if (!items) {
        throw new Error('Failed to load active subscribers');
      }
      return items as SuperadminSubscriptionRecord[];
    },
    staleTime: 60_000,
    gcTime: 300_000,
  });

  useEffect(() => {
    if (subscribersQuery.isError) {
      const msg = subscribersQuery.error instanceof Error
        ? subscribersQuery.error.message
        : 'Failed to load active subscribers';
      toast.error(msg, { id: 'superadmin-active-subscribers-load-error' });
    }
  }, [subscribersQuery.isError, subscribersQuery.error]);

  const subs = subscribersQuery.data ?? [];
  const loading = subscribersQuery.isPending;
  const errorMessage = subscribersQuery.isError
    ? subscribersQuery.error instanceof Error
      ? subscribersQuery.error.message
      : 'Failed to load active subscribers'
    : null;

  const showToast = useCallback((msg: string) => {
    toast.message(msg, { id: 'superadmin:superadmin_subscriptions:ActiveSubscribers:feedback' });
  }, []);

  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setPlanFilter('all');
    setStatusFilter('all');
    setCycleFilter('all');
  }, []);

  const hasActiveFilters = searchQuery !== '' || planFilter !== 'all' || statusFilter !== 'all' || cycleFilter !== 'all';

  const filteredSubs = useMemo(() => {
    return subs.filter((sub) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        sub.tenant.toLowerCase().includes(q) ||
        (sub.email ? sub.email.toLowerCase().includes(q) : false) ||
        (sub.plan && sub.plan.toLowerCase().includes(q)) ||
        (sub.phone && sub.phone.includes(q));

      const matchesPlan = planFilter === 'all' || sub.plan.toLowerCase() === planFilter.toLowerCase();
      const matchesStatus = statusFilter === 'all' || sub.status.toLowerCase() === statusFilter.toLowerCase();
      const matchesCycle = cycleFilter === 'all' || (sub.cycle && sub.cycle.toLowerCase() === cycleFilter.toLowerCase());

      return matchesSearch && matchesPlan && matchesStatus && matchesCycle;
    });
  }, [subs, searchQuery, planFilter, statusFilter, cycleFilter]);

  return {
    subs,
    loading,
    errorMessage,
    filteredSubs,
    searchQuery,
    setSearchQuery,
    planFilter,
    setPlanFilter,
    statusFilter,
    setStatusFilter,
    cycleFilter,
    setCycleFilter,
    isBulkWhatsAppOpen,
    setIsBulkWhatsAppOpen,
    hasActiveFilters,
    resetFilters,
    showToast,
  };
}
