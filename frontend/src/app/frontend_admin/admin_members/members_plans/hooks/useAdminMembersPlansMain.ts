// DATA FLOW: members_plans route/container -> this hook -> admin_members_plans_api -> backend.
import {
  ADMIN_PLANS_QUERY_KEYS,
  buildPlansScopeKey,
} from '@/app/frontend_admin/admin_members/members_plans/api/admin_members_plans.query_keys';
import {
  createAdminPlan,
  deleteAdminPlan,
  fetchAdminPlanShiftOptions,
  fetchAdminPlans,
  fetchAdminPlansKpis,
  fetchAdminPricingRules,
  saveAdminPricingRules,
  updateAdminPlan,
} from '@/app/frontend_admin/admin_members/members_plans/api/admin_members_plans_api';
import type { LibraryPricingConfig } from '@/app/frontend_admin/admin_members/members_plans/types/AdminMembersPlansComponentTypes';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { createIdempotencyKey } from '@/app/frontend_admin/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef } from 'react';

function usePlansTenantScope() {
  const { selectedBranch, selectedBranchId } = useAdminBranch();
  const currentUser = getCurrentUser('admin');
  const scope = useMemo(
    () => ({
      libraryId: currentUser?.libraryId ?? selectedBranch?.libraryId ?? null,
      branchId: selectedBranchId ?? 'all',
      userId: currentUser?.userId ?? 'anon',
      role: currentUser?.role ?? 'admin',
    }),
    [currentUser?.libraryId, currentUser?.role, currentUser?.userId, selectedBranch?.libraryId, selectedBranchId],
  );
  const scopeKey = buildPlansScopeKey(scope);
  const prevScopeKeyRef = useRef<string>(scopeKey);
  const isSameScope = prevScopeKeyRef.current === scopeKey;
  useEffect(() => {
    prevScopeKeyRef.current = scopeKey;
  }, [scopeKey]);
  return { scope, isSameScope };
}

/** Owns the Plans server-state lifecycle and stable feature query key. */
export function useAdminPlans(enabled = true) {
  const { scope, isSameScope } = usePlansTenantScope();
  return useQuery({
    queryKey: ADMIN_PLANS_QUERY_KEYS.list(scope),
    // fetchAdminPlans performs bounded multi-page loading (limit: 100, maxPages: 50).
    queryFn: () => fetchAdminPlans({ limit: 100 }),
    placeholderData: (previousData) => (isSameScope ? previousData : undefined),
    enabled,
  });
}

export function useAdminPlansKpis(enabled = true) {
  const { scope, isSameScope } = usePlansTenantScope();
  const { selectedBranchId } = useAdminBranch();
  return useQuery({
    queryKey: ADMIN_PLANS_QUERY_KEYS.kpis(scope),
    queryFn: () => fetchAdminPlansKpis(selectedBranchId),
    placeholderData: (previousData) => (isSameScope ? previousData : undefined),
    retry: false,
    enabled,
  });
}

export function useAdminPlansMutations() {
  const queryClient = useQueryClient();
  const createKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const updateKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const deleteKeyRef = useRef<{ id: string; key: string } | null>(null);

  const invalidatePlansAndPeers = () => {
    void queryClient.invalidateQueries({ queryKey: ADMIN_PLANS_QUERY_KEYS.all });
    void queryClient.invalidateQueries({ queryKey: ['admin_members_directory'] });
    void queryClient.invalidateQueries({ queryKey: ['admin_seat_matrix'] });
    void queryClient.invalidateQueries({ queryKey: ['admin_dashboard_overview'] });
  };

  const createMutation = useMutation({
    mutationFn: (payload: Parameters<typeof createAdminPlan>[0]) => {
      const sig = JSON.stringify({ op: 'CREATE', payload });
      if (createKeyRef.current?.sig !== sig) createKeyRef.current = { sig, key: createIdempotencyKey() };
      return createAdminPlan(payload, createKeyRef.current.key);
    },
    onSuccess: () => { createKeyRef.current = null; invalidatePlansAndPeers(); },
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Parameters<typeof updateAdminPlan>[1] }) => {
      const sig = JSON.stringify({ op: 'UPDATE', id, payload });
      if (updateKeyRef.current?.sig !== sig) updateKeyRef.current = { sig, key: createIdempotencyKey() };
      return updateAdminPlan(id, payload, updateKeyRef.current.key);
    },
    onSuccess: () => { updateKeyRef.current = null; invalidatePlansAndPeers(); },
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => {
      if (deleteKeyRef.current?.id !== id) deleteKeyRef.current = { id, key: createIdempotencyKey() };
      return deleteAdminPlan(id, deleteKeyRef.current.key);
    },
    onSuccess: () => { deleteKeyRef.current = null; invalidatePlansAndPeers(); },
  });
  return { createMutation, updateMutation, deleteMutation } as const;
}

export function useAdminPlanShiftOptions(branchId?: string | null, enabled = true) {
  const { scope, isSameScope } = usePlansTenantScope();
  return useQuery({
    queryKey: ADMIN_PLANS_QUERY_KEYS.shifts(scope, branchId),
    queryFn: () => fetchAdminPlanShiftOptions(branchId),
    placeholderData: (previousData) => (isSameScope ? previousData : undefined),
    staleTime: 30_000,
    enabled,
  });
}

export function useAdminPricingRules(enabled = true) {
  const { scope, isSameScope } = usePlansTenantScope();
  return useQuery({
    queryKey: ADMIN_PLANS_QUERY_KEYS.pricingRules(scope),
    queryFn: fetchAdminPricingRules,
    placeholderData: (previousData) => (isSameScope ? previousData : undefined),
    enabled,
  });
}

export function useAdminPricingRulesMutation() {
  const queryClient = useQueryClient();
  const saveKeyRef = useRef<{ sig: string; key: string } | null>(null);

  return useMutation({
    mutationFn: (payload: LibraryPricingConfig) => {
      const sig = JSON.stringify({ op: 'PRICING_RULES', payload });
      if (saveKeyRef.current?.sig !== sig) saveKeyRef.current = { sig, key: createIdempotencyKey() };
      return saveAdminPricingRules(payload, saveKeyRef.current.key);
    },
    onSuccess: () => {
      saveKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_PLANS_QUERY_KEYS.all });
      void queryClient.invalidateQueries({ queryKey: ['admin_members_directory'] });
    },
  });
}
