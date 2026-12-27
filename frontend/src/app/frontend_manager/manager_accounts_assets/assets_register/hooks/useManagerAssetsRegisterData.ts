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
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

export function useManagerAssetsRegisterData(libraryId?: string) {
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

  const query = useQuery({
    queryKey: MANAGER_ASSETS_REGISTER_QUERY_KEYS.scopedList(scope),
    queryFn: async () => {
      const pageSize = 100;
      const all = [];
      for (let page = 1; page <= 20; page += 1) {
        const res = await fetchManagerAssetsRegister({
          ...(scope.branchId ? { branchId: scope.branchId } : {}),
          page,
          limit: pageSize,
        });
        if (!res.success) throw res;
        all.push(...res.data);
        const total = res.meta?.total ?? all.length;
        if (res.data.length < pageSize || all.length >= total) break;
      }
      return all;
    },
  });

  const assets = query.data ?? [];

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
    isLoading: query.isPending,
    isError: query.isError,
    error: safeError,
    refetch: query.refetch,
    ...mutations,
  };
}
