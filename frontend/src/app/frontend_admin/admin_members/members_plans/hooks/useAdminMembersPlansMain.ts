// DATA FLOW: members_plans route/container -> this hook -> admin_members_plans_api -> backend.
import {
  ADMIN_PLANS_QUERY_KEYS,
  buildPlansScopeKey,
} from '@/app/frontend_admin/admin_members/members_plans/api/admin_members_plans.query_keys';
import {
  createAdminPlan,
  deleteAdminPlan,
  fetchAdminPlans,
  fetchAdminPricingRules,
  saveAdminPricingRules,
  updateAdminPlan,
} from '@/app/frontend_admin/admin_members/members_plans/api/admin_members_plans_api';
import type { LibraryPricingConfig } from '@/app/frontend_admin/admin_members/members_plans/types/AdminMembersPlansComponentTypes';
import { saveLibraryPricingConfig } from '@/app/frontend_admin/admin_members/members_plans/utils/AdminMembersPlansPricingEngine';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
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
    queryFn: () => fetchAdminPlans({ limit: 100 }),
    placeholderData: (previousData) => (isSameScope ? previousData : undefined),
    enabled,
  });
}

export function useAdminPlansMutations() {
  const queryClient = useQueryClient();
  const createKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const updateKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const deleteKeyRef = useRef<{ id: string; key: string } | null>(null);

  const createMutation = useMutation({
    mutationFn: (payload: Parameters<typeof createAdminPlan>[0]) => {
      const sig = JSON.stringify({ op: 'CREATE', payload });
      if (createKeyRef.current?.sig !== sig) createKeyRef.current = { sig, key: createIdempotencyKey() };
      return createAdminPlan(payload, createKeyRef.current.key);
    },
    onSuccess: () => {
      createKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_PLANS_QUERY_KEYS.all });
    },
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Parameters<typeof updateAdminPlan>[1] }) => {
      const sig = JSON.stringify({ op: 'UPDATE', id, payload });
      if (updateKeyRef.current?.sig !== sig) updateKeyRef.current = { sig, key: createIdempotencyKey() };
      return updateAdminPlan(id, payload, updateKeyRef.current.key);
    },
    onSuccess: () => {
      updateKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_PLANS_QUERY_KEYS.all });
    },
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => {
      if (deleteKeyRef.current?.id !== id) deleteKeyRef.current = { id, key: createIdempotencyKey() };
      return deleteAdminPlan(id, deleteKeyRef.current.key);
    },
    onSuccess: () => {
      deleteKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_PLANS_QUERY_KEYS.all });
    },
  });
  return { createMutation, updateMutation, deleteMutation } as const;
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
    onSuccess: (saved) => {
      saveKeyRef.current = null;
      saveLibraryPricingConfig(saved);
      void queryClient.invalidateQueries({ queryKey: ADMIN_PLANS_QUERY_KEYS.all });
    },
  });
}
