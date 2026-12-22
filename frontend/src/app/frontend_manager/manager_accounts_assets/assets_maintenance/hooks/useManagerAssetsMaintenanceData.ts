'use client';
// DATA FLOW: Verified session scope -> TanStack Query v5 maintenance logs & asset options -> backend.
import {
  fetchManagerAssetsMaintenance,
  fetchManagerMaintenanceAssets,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/api/manager_assets_maintenance.api';
import {
  MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS,
  type ManagerAssetsMaintenanceQueryTenantScope,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/api/manager_assets_maintenance.query_keys';
import { useManagerAssetsMaintenanceMutations } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/hooks/useManagerAssetsMaintenanceMutations';
import type { MaintenanceAssetOption, MaintenanceLogItem } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/types/ManagerAssetsMaintenanceTypes';
import {
  MaintenanceDomainError,
  resolveMaintenanceErrorMessage,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/utils/ManagerAssetsMaintenanceErrorHelpers';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

function useMaintenanceSessionScope(libraryId?: string): ManagerAssetsMaintenanceQueryTenantScope {
  return useMemo(() => {
    const user = getCurrentUser('manager');
    return {
      tenantId: user?.tenantId ?? user?.libraryId ?? libraryId,
      branchId: user?.branchId ?? undefined,
      userId: user?.id ?? user?.userId,
    };
  }, [libraryId]);
}

export function useManagerAssetsMaintenanceData(libraryId?: string) {
  const tErrors = useTranslations('manager.manager_assets_maintenance.errors');
  const sessionScope = useMaintenanceSessionScope(libraryId);

  const query = useQuery({
    queryKey: MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS.scopedList(sessionScope),
    staleTime: 30_000,
    queryFn: async (): Promise<MaintenanceLogItem[]> => {
      const res = await fetchManagerAssetsMaintenance(sessionScope.branchId ? { branchId: sessionScope.branchId } : undefined);
      if (!res.success) throw new MaintenanceDomainError(res.errorCode, res.statusCode);
      return res.data;
    },
  });

  const logsList = query.data ?? [];
  const mutations = useManagerAssetsMaintenanceMutations({ sessionScope, logsList });

  return {
    logsList,
    ...mutations,
    refetchLogs: query.refetch,
    isPending: query.isPending,
    isLoading: query.isPending,
    isFetching: query.isFetching,
    error: query.isError ? resolveMaintenanceErrorMessage(query.error, tErrors) : null,
  };
}

export function useManagerMaintenanceAssetOptions(isOpen: boolean, libraryId?: string) {
  const tErrors = useTranslations('manager.manager_assets_maintenance.errors');
  const sessionScope = useMaintenanceSessionScope(libraryId);
  const query = useQuery({
    queryKey: MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS.scopedAssets(sessionScope),
    enabled: isOpen,
    staleTime: 60_000,
    queryFn: async (): Promise<MaintenanceAssetOption[]> => {
      const res = await fetchManagerMaintenanceAssets(sessionScope.branchId ? { branchId: sessionScope.branchId } : undefined);
      if (!res.success) throw new MaintenanceDomainError(res.errorCode, res.statusCode);
      return res.data;
    },
  });
  return {
    options: query.data ?? [],
    isPending: query.isPending,
    isError: query.isError,
    error: query.isError ? resolveMaintenanceErrorMessage(query.error, tErrors) : null,
    refetch: query.refetch,
  };
}
