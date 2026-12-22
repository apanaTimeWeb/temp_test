// RESPONSIBILITY: TanStack Query v5 hook fetching Manager portal feature entitlements scoped to verified session branch.
'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { fetchManagerFeatureEntitlements } from '@/app/frontend_manager/manager_navigation/navigation/api/manager_navigation_navigation.api';
import { mapManagerModuleIdsToHrefs } from '@/app/frontend_manager/manager_navigation/navigation/constants/ManagerFeatureModuleMap';
import type {
  ManagerFeatureDecision,
  ManagerFeatureVisibility,
  ManagerPortalEntitlementsPayload,
} from '@/app/frontend_manager/manager_navigation/navigation/schemas/manager_navigation_navigation.schemas';

export interface ManagerFeatureEntitlementState {
  readonly isPending: boolean;
  readonly isError: boolean;
  readonly planTier: ManagerPortalEntitlementsPayload['planTier'] | null;
  readonly enabledKeys: readonly string[];
  readonly lockedKeys: readonly string[];
  readonly hiddenKeys: readonly string[];
  readonly lockedHrefs: readonly string[];
  readonly hiddenHrefs: readonly string[];
  readonly getDecision: (moduleId: string) => ManagerFeatureDecision | null;
  readonly getVisibility: (moduleId: string) => ManagerFeatureVisibility;
}

export function useManagerFeatureEntitlements(): ManagerFeatureEntitlementState {
  const query = useQuery({
    queryKey: ['manager-navigation-entitlements'],
    queryFn: async () => {
      const res = await fetchManagerFeatureEntitlements();
      if (!res.success || !res.data) {
        throw new Error(res.message || 'Failed to load entitlements');
      }
      return res.data;
    },
    staleTime: 60_000,
    refetchOnWindowFocus: true,
    retry: false,
  });

  return useMemo<ManagerFeatureEntitlementState>(() => {
    const data = query.data;
    const enabledKeys = data?.enabledKeys ?? [];
    const lockedKeys = data?.lockedKeys ?? [];
    const hiddenKeys = data?.hiddenKeys ?? [];
    return {
      isPending: query.isPending,
      isError: query.isError,
      planTier: data?.planTier ?? null,
      enabledKeys,
      lockedKeys,
      hiddenKeys,
      lockedHrefs: mapManagerModuleIdsToHrefs(lockedKeys),
      hiddenHrefs: mapManagerModuleIdsToHrefs(hiddenKeys),
      getDecision: (moduleId: string) => data?.decisions[moduleId] ?? null,
      getVisibility: (moduleId: string) => data?.decisions[moduleId]?.visibility ?? 'VISIBLE',
    };
  }, [query.data, query.isError, query.isPending]);
}
