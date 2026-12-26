// RESPONSIBILITY: TanStack Query v5 hook fetching Admin portal feature entitlements scoped to selected branch.
'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { fetchAdminNavigationEntitlements } from '@/app/frontend_admin/admin_navigation/navigation_shell/api/admin_navigation_shell.api';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { mapAdminModuleIdsToHrefs } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminFeatureModuleMap';
import { getCurrentUser } from '@/lib/auth';
import type {
  AdminFeatureDecision,
  AdminFeatureVisibility,
  AdminPortalEntitlementsPayload,
} from '@/app/frontend_admin/admin_navigation/navigation_shell/schemas/admin_navigation_shell_entitlements.schema';

const BILLING_RECOVERY_MODULES = new Set([
  'admin:settings-profile',
  'admin:settings-support',
  'admin:settings-security',
]);

export interface AdminFeatureEntitlementState {
  readonly isPending: boolean;
  readonly isError: boolean;
  readonly planTier: AdminPortalEntitlementsPayload['planTier'] | null;
  readonly enabledKeys: readonly string[];
  readonly lockedKeys: readonly string[];
  readonly hiddenKeys: readonly string[];
  readonly lockedHrefs: readonly string[];
  readonly hiddenHrefs: readonly string[];
  readonly getDecision: (moduleId: string) => AdminFeatureDecision | null;
  readonly getVisibility: (moduleId: string) => AdminFeatureVisibility;
}

export function useAdminFeatureEntitlements(): AdminFeatureEntitlementState {
  const { selectedBranchId, selectedBranch } = useAdminBranch();
  const currentUser = getCurrentUser('admin');
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? (typeof currentUser?.tenantId === 'string' ? currentUser.tenantId : null) ?? 'unknown';
  const userId = typeof currentUser?.id === 'string' ? currentUser.id : typeof currentUser?.userId === 'string' ? currentUser.userId : 'anon';
  const role = typeof currentUser?.role === 'string' ? currentUser.role : 'admin';
  const branchParam =
    selectedBranchId && selectedBranchId !== 'all' && selectedBranchId !== 'ALL' ? selectedBranchId : undefined;

  const query = useQuery({
    queryKey: ['admin-navigation-entitlements', role, libraryId, branchParam ?? 'all', userId],
    queryFn: async () => {
      const res = await fetchAdminNavigationEntitlements(branchParam);
      if (!res.success || !res.data) {
        throw new Error(res.message || 'Failed to load entitlements');
      }
      return res.data;
    },
    staleTime: 15_000,
    refetchOnWindowFocus: true,
    retry: false,
  });

  return useMemo<AdminFeatureEntitlementState>(() => {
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
      lockedHrefs: mapAdminModuleIdsToHrefs(lockedKeys),
      hiddenHrefs: mapAdminModuleIdsToHrefs(hiddenKeys),
      getDecision: (moduleId: string) => data?.decisions[moduleId] ?? null,
      getVisibility: (moduleId: string) => {
        const resolved = data?.decisions[moduleId]?.visibility;
        if (resolved) return resolved;
        return BILLING_RECOVERY_MODULES.has(moduleId) ? 'VISIBLE' : 'HIDDEN';
      },
    };
  }, [query.data, query.isError, query.isPending]);
}
