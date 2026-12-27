'use client';
// RESPONSIBILITY: Server CSV export mutation hook for manager assets_register.

import { exportManagerAssetsRegisterReport } from '@/app/frontend_manager/manager_accounts_assets/assets_register/api/manager_assets_register.api';
import type { ManagerAssetsRegisterQueryTenantScope } from '@/app/frontend_manager/manager_accounts_assets/assets_register/api/manager_assets_register.query_keys';
import {
  resolveAssetRegisterErrorMessage,
  type AssetRegisterErrorKey,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/utils/ManagerAssetsRegisterErrorHelpers';
import { downloadServerAssetRegisterCsv } from '@/app/frontend_manager/manager_accounts_assets/assets_register/utils/ManagerAssetsRegisterExportHelpers';
import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { toast } from '@/lib/toast';

export function useManagerAssetsRegisterExport(scope: ManagerAssetsRegisterQueryTenantScope) {
  const tUi = useTranslations('manager.manager_assets_register.ui');
  const tErrors = useTranslations('manager.manager_assets_register.errors');

  const mutation = useMutation({
    mutationFn: async (filters?: { status?: string; category?: string; search?: string }) => {
      const res = await exportManagerAssetsRegisterReport({
        ...(scope.branchId ? { branchId: scope.branchId } : {}),
        ...(filters?.status && filters.status !== 'all' ? { status: filters.status } : {}),
        ...(filters?.category && filters.category !== 'all' ? { category: filters.category } : {}),
        ...(filters?.search?.trim() ? { search: filters.search.trim() } : {}),
      });
      if (!res.success) throw res;
      return res.data;
    },
    onSuccess: (payload) => {
      downloadServerAssetRegisterCsv(payload.csv, payload.filename);
      toast.success(tUi('toast_server_export_success'), { id: 'manager-assets-server-export' });
    },
    onError: (err) => {
      toast.error(
        resolveAssetRegisterErrorMessage(err, (k: AssetRegisterErrorKey) => tErrors(k)),
        { id: 'manager-assets-server-export-error' },
      );
    },
  });

  const exportServerCsv = useCallback(async (filters?: { status?: string; category?: string; search?: string }): Promise<void> => {
    try {
      await mutation.mutateAsync(filters);
    } catch {
      // handled in onError
    }
  }, [mutation]);

  return { exportServerCsv, isExportingCsv: mutation.isPending };
}
