'use client';
// RESPONSIBILITY: TanStack Query v5 read hook for assets_register with strict session/tenant scoping.
// DATA FLOW: auth session -> scoped queryKey -> assets_register.api -> safe localized errors + mutations.

import { fetchManagerAssetsRegister } from '@/app/frontend_manager/manager_accounts_assets/assets_register/api/manager_assets_register.api';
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
      tenantId: sessionUser?.tenantId ?? sessionUser?.libraryId,
      branchId: libraryId ?? sessionUser?.branchId ?? sessionUser?.libraryId,
      userId: sessionUser?.id,
    }),
    [libraryId, sessionUser?.tenantId, sessionUser?.libraryId, sessionUser?.branchId, sessionUser?.id],
  );

  const query = useQuery({
    queryKey: MANAGER_ASSETS_REGISTER_QUERY_KEYS.scopedList(scope),
    queryFn: async () => {
      const res = await fetchManagerAssetsRegister(
        scope.branchId ? { branchId: scope.branchId } : undefined,
      );
      if (!res.success) throw res;
      return res.data;
    },
  });

  const assets = query.data ?? [];
  const mutations = useManagerAssetsRegisterMutations(assets, scope);

  const safeError = query.isError
    ? resolveAssetRegisterErrorMessage(query.error, (k: AssetRegisterErrorKey) => tErrors(k))
    : null;

  return {
    assets,
    isLoading: query.isPending,
    isError: query.isError,
    error: safeError,
    refetch: query.refetch,
    ...mutations,
  };
}
