// hooks/useAdminAssetsRegisterMutations.ts
'use client';
import {
  createAdminAsset,
  updateAdminAssetAmc,
} from '@/app/frontend_admin/admin_assets/assets_register/api/admin_assets_register.api';
import { adminAssetsRegisterQueryKeys } from '@/app/frontend_admin/admin_assets/assets_register/api/admin_assets_register.query_keys';
import type {
  CreateAssetPayload,
  UpdateAmcPayload,
} from '@/app/frontend_admin/admin_assets/assets_register/types/AdminAssetsRegisterTypes';
import { resolveAdminAssetsRegisterErrorMessage } from '@/app/frontend_admin/admin_assets/assets_register/utils/resolveAdminAssetsRegisterErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from '@/lib/toast';

export function useAdminAssetsRegisterMutations() {
  const t = useTranslations('ADMIN_ASSETS_REGISTER');
  const queryClient = useQueryClient();
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const currentUser = getCurrentUser('admin');
  const branchId = !isAllBranches && selectedBranchId && selectedBranchId !== 'ALL' ? selectedBranchId : undefined;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? currentUser?.libraryId ?? null;
  const userId = currentUser?.userId ?? null;
  const role = currentUser?.role ?? 'admin';
  const scope = useMemo(() => ({ role, libraryId, branchId: branchId ?? null, userId }), [role, libraryId, branchId, userId]);

  const keysRef = useRef<Record<string, string>>({});
  const getKey = useCallback((intent: string) => {
    if (!keysRef.current[intent]) keysRef.current[intent] = createIdempotencyKey();
    return keysRef.current[intent];
  }, []);
  const clearKey = useCallback((intent: string) => {
    delete keysRef.current[intent];
  }, []);

  const createMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: CreateAssetPayload; idempotencyKey: string }) =>
      createAdminAsset(payload, idempotencyKey),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminAssetsRegisterQueryKeys.all(scope) });
    },
  });

  const amcMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: UpdateAmcPayload; idempotencyKey: string }) =>
      updateAdminAssetAmc(payload, idempotencyKey),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminAssetsRegisterQueryKeys.all(scope) });
    },
  });

  const handleCreateAsset = useCallback(
    async (payload: CreateAssetPayload) => {
      if (createMutation.isPending) return false;
      const intent = `create:${JSON.stringify(payload)}`;
      try {
        await createMutation.mutateAsync({ payload, idempotencyKey: getKey(intent) });
        clearKey(intent);
        toast.success(t('MODAL_ADD.SUCCESS_TOAST', { code: payload.assetCode }), {
          id: `asset-create-${payload.assetCode}`,
        });
        return true;
      } catch (err) {
        toast.error(
          resolveAdminAssetsRegisterErrorMessage(err, {
            network: t('ERROR_NETWORK'),
            timeout: t('ERROR_TIMEOUT'),
            generic: t('MODAL_ADD.ERROR_TOAST'),
          }),
          { id: `asset-create-err-${payload.assetCode}` },
        );
        return false;
      }
    },
    [clearKey, createMutation, getKey, t]
  );

  const handleUpdateAmc = useCallback(
    async (payload: UpdateAmcPayload) => {
      if (amcMutation.isPending) return false;
      const intent = `amc:${JSON.stringify(payload)}`;
      try {
        await amcMutation.mutateAsync({ payload, idempotencyKey: getKey(intent) });
        clearKey(intent);
        toast.success(t('MODAL_AMC.SUCCESS_TOAST', { name: payload.amcVendorName }), {
          id: `asset-amc-${payload.assetId}`,
        });
        return true;
      } catch (err) {
        toast.error(
          resolveAdminAssetsRegisterErrorMessage(err, {
            network: t('ERROR_NETWORK'),
            timeout: t('ERROR_TIMEOUT'),
            generic: t('MODAL_AMC.ERROR_TOAST'),
          }),
          { id: `asset-amc-err-${payload.assetId}` },
        );
        return false;
      }
    },
    [amcMutation, clearKey, getKey, t]
  );

  return {
    isSubmitting: createMutation.isPending || amcMutation.isPending,
    handleCreateAsset,
    handleUpdateAmc,
  };
}
