// RESPONSIBILITY: TanStack Query v5 hook fetching Manager portal feature entitlements scoped to verified tenant/branch/user with fail-closed defaults.
'use client';

import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';

import { fetchManagerFeatureEntitlements } from '@/app/frontend_manager/manager_navigation/navigation/api/manager_navigation_navigation.api';
import { MANAGER_NAVIGATION_NAVIGATION_QUERY_KEYS } from '@/app/frontend_manager/manager_navigation/navigation/api/manager_navigation_navigation.query_keys';
import { mapManagerModuleIdsToHrefs } from '@/app/frontend_manager/manager_navigation/navigation/constants/ManagerFeatureModuleMap';
import type {
  ManagerFeatureDecision,
  ManagerFeatureVisibility,
  ManagerPortalEntitlementsPayload,
} from '@/app/frontend_manager/manager_navigation/navigation/schemas/manager_navigation_navigation.schemas';
import type { ManagerNavigationTenantScope } from '@/app/frontend_manager/manager_navigation/navigation/types/ManagerNavigationNavigationComponentTypes';
import { getCurrentUser } from '@/lib/auth';

export interface ManagerFeatureEntitlementState {
  readonly isPending: boolean;
  readonly isError: boolean;
  readonly planTier: ManagerPortalEntitlementsPayload['planTier'] | null;
  readonly subscriptionStatus: string | null;
  readonly subscriptionExpired: boolean;
  readonly isBillingRecoveryOnly: boolean;
  readonly isGracePeriod: boolean;
  readonly enabledKeys: readonly string[];
  readonly lockedKeys: readonly string[];
  readonly hiddenKeys: readonly string[];
  readonly lockedHrefs: readonly string[];
  readonly hiddenHrefs: readonly string[];
  readonly getDecision: (moduleId: string) => ManagerFeatureDecision | null;
  readonly getVisibility: (moduleId: string) => ManagerFeatureVisibility;
  readonly refetch: () => Promise<unknown>;
}

function readLocalManagerScope(): ManagerNavigationTenantScope {
  const user = getCurrentUser('manager');
  const tenantId =
    typeof user?.libraryId === 'string' && user.libraryId.trim()
      ? user.libraryId.trim()
      : typeof user?.tenantId === 'string' && user.tenantId.trim()
        ? user.tenantId.trim()
        : 'active-tenant';
  const branchId =
    typeof user?.branchId === 'string' && user.branchId.trim() ? user.branchId.trim() : null;
  const userId =
    typeof user?.id === 'string' && user.id.trim()
      ? user.id.trim()
      : typeof user?.userId === 'string' && user.userId.trim()
        ? user.userId.trim()
        : 'active-manager';
  return { tenantId, branchId, userId };
}

export function useManagerFeatureEntitlements(
  scope?: Partial<ManagerNavigationTenantScope>,
): ManagerFeatureEntitlementState {
  const [localScope, setLocalScope] = useState<ManagerNavigationTenantScope>({
    tenantId: 'active-tenant',
    branchId: null,
    userId: 'active-manager',
  });

  // Dependency rationale: read manager auth metadata once after client mount to avoid SSR hydration drift.
  useEffect(() => {
    setLocalScope(readLocalManagerScope());
  }, []);

  const tenantScope = useMemo<ManagerNavigationTenantScope>(
    () => ({
      tenantId: scope?.tenantId ?? localScope.tenantId,
      branchId: scope?.branchId !== undefined ? scope.branchId : localScope.branchId,
      userId: scope?.userId ?? localScope.userId,
    }),
    [localScope.branchId, localScope.tenantId, localScope.userId, scope?.branchId, scope?.tenantId, scope?.userId],
  );

  const query = useQuery({
    queryKey: MANAGER_NAVIGATION_NAVIGATION_QUERY_KEYS.entitlements(tenantScope),
    queryFn: async () => {
      const res = await fetchManagerFeatureEntitlements();
      if (!res.success || !res.data) {
        throw new Error(res.message || 'Failed to load entitlements');
      }
      return res.data;
    },
    staleTime: 15_000,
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
      subscriptionStatus: data?.subscriptionStatus ?? null,
      subscriptionExpired: Boolean(data?.subscriptionExpired),
      isBillingRecoveryOnly: Boolean(data?.isBillingRecoveryOnly),
      isGracePeriod: Boolean(data?.isGracePeriod),
      enabledKeys,
      lockedKeys,
      hiddenKeys,
      lockedHrefs: mapManagerModuleIdsToHrefs(lockedKeys),
      hiddenHrefs: mapManagerModuleIdsToHrefs(hiddenKeys),
      getDecision: (moduleId: string) => data?.decisions[moduleId] ?? null,
      getVisibility: (moduleId: string) => data?.decisions[moduleId]?.visibility ?? 'HIDDEN',
      refetch: query.refetch,
    };
  }, [query.data, query.isError, query.isPending, query.refetch]);
}
