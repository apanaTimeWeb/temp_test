'use client';
// RESPONSIBILITY: TanStack Query v5 read hook for assets_register with strict session/tenant scoping.
// DATA FLOW: auth session -> scoped queryKey -> assets_register.api -> safe localized errors + mutations.

import {
  fetchManagerAssetsRegister,
  fetchManagerAssetsRegisterKpis,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/api/manager_assets_register.api';
import {
  MANAGER_ASSETS_REGISTER_QUERY_KEYS,
  type ManagerAssetsRegisterQueryTenantScope,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/api/manager_assets_register.query_keys';
import { useManagerAssetsRegisterMutations } from '@/app/frontend_manager/manager_accounts_assets/assets_register/hooks/useManagerAssetsRegisterMutations';
import {
  resolveAssetRegisterErrorMessage,
  type AssetRegisterErrorKey,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/utils/ManagerAssetsRegisterErrorHelpers';
import { getCurrentUser } from '@/lib/auth';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

export interface UseManagerAssetsRegisterFilters {
  search?: string;
  category?: string;
  status?: string;
}

const ASSET_STATUS_TO_BE: Record<string, string> = {
  active: 'OPERATIONAL',
  maintenance: 'UNDER_REPAIR',
  disposed: 'DISPOSED',
};

export function useManagerAssetsRegisterData(libraryId?: string, filters?: UseManagerAssetsRegisterFilters) {
  const tErrors = useTranslations('manager.manager_assets_register.errors');
  const sessionUser = getCurrentUser('manager');

  const scope = useMemo<ManagerAssetsRegisterQueryTenantScope>(
    () => ({
      tenantId: sessionUser?.tenantId ?? sessionUser?.libraryId ?? libraryId,
      branchId: sessionUser?.branchId ?? undefined,
      userId: sessionUser?.id,
    }),
    [libraryId, sessionUser?.tenantId, sessionUser?.libraryId, sessionUser?.branchId, sessionUser?.id],
  );

  const normalizedFilters = useMemo(() => {
    const rawStatus = filters?.status?.trim();
    const mappedStatus =
      rawStatus && rawStatus !== 'all'
        ? ASSET_STATUS_TO_BE[rawStatus.toLowerCase()] ?? rawStatus.toUpperCase()
        : undefined;
    const category = filters?.category?.trim();
    const search = filters?.search?.trim();
    return {
      ...(mappedStatus ? { status: mappedStatus } : {}),
      ...(category && category !== 'all' ? { category } : {}),
      ...(search ? { search } : {}),
    };
  }, [filters?.status, filters?.category, filters?.search]);

  const hasFilters = Boolean(normalizedFilters.status || normalizedFilters.category || normalizedFilters.search);

  const query = useQuery({
    queryKey: hasFilters
      ? ([...MANAGER_ASSETS_REGISTER_QUERY_KEYS.scopedList(scope), normalizedFilters] as const)
      : MANAGER_ASSETS_REGISTER_QUERY_KEYS.scopedList(scope),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const pageSize = 100;
      const maxPages = 20;
      const all = [];
      let totalCount = 0;
      let isTruncated = false;
      for (let page = 1; page <= maxPages; page += 1) {
        const res = await fetchManagerAssetsRegister({
          ...(scope.branchId ? { branchId: scope.branchId } : {}),
          ...normalizedFilters,
          page,
          limit: pageSize,
        });
        if (!res.success) throw res;
        all.push(...res.data);
        totalCount = Math.max(totalCount, res.meta?.total ?? all.length);
        if (res.data.length < pageSize || all.length >= totalCount) break;
        if (page === maxPages && all.length < totalCount) isTruncated = true;
      }
      return { items: all, isTruncated, totalCount };
    },
  });

  const assets = query.data?.items ?? [];
  const isListTruncated = query.data?.isTruncated ?? false;
  const totalServerCount = query.data?.totalCount ?? assets.length;

  const kpisQuery = useQuery({
    queryKey: MANAGER_ASSETS_REGISTER_QUERY_KEYS.scopedKpis(scope),
    queryFn: async () => {
      const res = await fetchManagerAssetsRegisterKpis(scope.branchId);
      if (!res.success) throw res;
      return res.data;
    },
  });

  const mutations = useManagerAssetsRegisterMutations(assets, scope);

  const safeError = query.isError
    ? resolveAssetRegisterErrorMessage(query.error, (k: AssetRegisterErrorKey) => tErrors(k))
    : null;

  return {
    assets,
    kpis: kpisQuery.data ?? null,
    isTruncated: isListTruncated,
    isListTruncated,
    totalServerCount,
    isLoading: query.isPending,
    isError: query.isError,
    error: safeError,
    refetch: query.refetch,
    ...mutations,
  };
}
