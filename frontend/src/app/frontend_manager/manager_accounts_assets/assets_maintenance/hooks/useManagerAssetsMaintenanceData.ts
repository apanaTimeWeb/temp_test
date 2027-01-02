'use client';
// DATA FLOW: Verified session scope -> TanStack Query v5 maintenance logs & asset options -> backend.
import { MANAGER_MAINTENANCE_HTTP_STATUS } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/constants/ManagerAssetsMaintenanceConstants';
import {
  fetchManagerAssetsMaintenance,
  fetchManagerAssetsMaintenanceKpis,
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
import { StatusCodes } from 'http-status-codes';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { getCurrentUser } from '@/lib/auth';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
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

export interface UseManagerAssetsMaintenanceFilters {
  search?: string;
  status?: string;
  priority?: string;
  maintenanceType?: string;
  category?: string;
}

const MAINT_STATUS_TO_BE: Record<string, string> = {
  pending: 'PENDING',
  'in-progress': 'IN_PROGRESS',
  in_progress: 'IN_PROGRESS',
  completed: 'COMPLETED',
};

const extractSafeMaintenanceDetail = (res: { statusCode?: number; message?: unknown }): string | undefined => {
  const status = res.statusCode ?? 0;
  if (
    status !== MANAGER_MAINTENANCE_HTTP_STATUS.BAD_REQUEST &&
    status !== MANAGER_MAINTENANCE_HTTP_STATUS.FORBIDDEN &&
    status !== MANAGER_MAINTENANCE_HTTP_STATUS.NOT_FOUND &&
    status !== MANAGER_MAINTENANCE_HTTP_STATUS.CONFLICT &&
    status !== StatusCodes.UNPROCESSABLE_ENTITY
  ) {
    return undefined;
  }
  const resolved = resolveSafeApiErrorMessage(typeof res.message === 'string' ? res.message : undefined, status, '');
  return resolved || undefined;
};

export function useManagerAssetsMaintenanceData(libraryId?: string, filters?: UseManagerAssetsMaintenanceFilters) {
  const tErrors = useTranslations('manager.manager_assets_maintenance.errors');
  const sessionScope = useMaintenanceSessionScope(libraryId);

  const normalizedFilters = useMemo(() => {
    const rawStatus = filters?.status?.trim();
    const mappedStatus =
      rawStatus && rawStatus !== 'all'
        ? MAINT_STATUS_TO_BE[rawStatus.toLowerCase()] ?? rawStatus.toUpperCase()
        : undefined;
    const rawPriority = filters?.priority?.trim();
    const priority = rawPriority && rawPriority !== 'all' ? rawPriority.toUpperCase() : undefined;
    const rawType = (filters?.maintenanceType ?? filters?.category)?.trim();
    const maintenanceType = rawType && rawType !== 'all' ? rawType.toUpperCase() : undefined;
    const search = filters?.search?.trim();
    return {
      ...(mappedStatus ? { status: mappedStatus } : {}),
      ...(priority ? { priority } : {}),
      ...(maintenanceType ? { maintenanceType } : {}),
      ...(search ? { search } : {}),
    };
  }, [filters?.status, filters?.priority, filters?.maintenanceType, filters?.category, filters?.search]);

  const hasFilters = Boolean(
    normalizedFilters.status || normalizedFilters.priority || normalizedFilters.maintenanceType || normalizedFilters.search,
  );

  const query = useQuery({
    queryKey: hasFilters
      ? ([...MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS.scopedList(sessionScope), normalizedFilters] as const)
      : MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS.scopedList(sessionScope),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<{ items: MaintenanceLogItem[]; isTruncated: boolean; totalCount: number }> => {
      const pageSize = 100;
      const maxPages = 20;
      const all: MaintenanceLogItem[] = [];
      let totalCount = 0;
      let isTruncated = false;
      for (let page = 1; page <= maxPages; page += 1) {
        const res = await fetchManagerAssetsMaintenance({
          ...(sessionScope.branchId ? { branchId: sessionScope.branchId } : {}),
          ...normalizedFilters,
          page,
          limit: pageSize,
        });
        if (!res.success) throw new MaintenanceDomainError(res.errorCode, res.statusCode, extractSafeMaintenanceDetail(res));
        all.push(...res.data);
        totalCount = Math.max(totalCount, res.meta?.total ?? all.length);
        if (res.data.length < pageSize || all.length >= totalCount) break;
        if (page === maxPages && all.length < totalCount) isTruncated = true;
      }
      return { items: all, isTruncated, totalCount };
    },
  });

  const kpisQuery = useQuery({
    queryKey: MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS.scopedKpis(sessionScope),
    staleTime: 30_000,
    queryFn: async () => {
      const res = await fetchManagerAssetsMaintenanceKpis(sessionScope.branchId);
      if (!res.success) throw new MaintenanceDomainError(res.errorCode, res.statusCode, extractSafeMaintenanceDetail(res));
      return res.data;
    },
  });

  const logsList = query.data?.items ?? [];
  const isListTruncated = query.data?.isTruncated ?? false;
  const totalServerCount = query.data?.totalCount ?? logsList.length;
  const mutations = useManagerAssetsMaintenanceMutations({ sessionScope, logsList });

  return {
    logsList,
    kpis: kpisQuery.data ?? null,
    isTruncated: isListTruncated,
    isListTruncated,
    totalServerCount,
    ...mutations,
    refetchLogs: () => Promise.all([query.refetch(), kpisQuery.refetch()]),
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
      if (!res.success) throw new MaintenanceDomainError(res.errorCode, res.statusCode, extractSafeMaintenanceDetail(res));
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
