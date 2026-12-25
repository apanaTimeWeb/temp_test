// hooks/useAdminAssetsRegisterMutations.ts
'use client';
import {
  createAdminAsset,
  deleteAdminAsset,
  updateAdminAsset,
  updateAdminAssetAmc,
} from '@/app/frontend_admin/admin_assets/assets_register/api/admin_assets_register.api';
import { adminAssetsRegisterQueryKeys } from '@/app/frontend_admin/admin_assets/assets_register/api/admin_assets_register.query_keys';
import type {
  CreateAssetPayload,
  UpdateAmcPayload,
  UpdateAssetPayload,
} from '@/app/frontend_admin/admin_assets/assets_register/types/AdminAssetsRegisterTypes';
import { resolveAdminAssetsRegisterErrorMessage } from '@/app/frontend_admin/admin_assets/assets_register/utils/resolveAdminAssetsRegisterErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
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

  const invalidate = useCallback(
    () => queryClient.invalidateQueries({ queryKey: adminAssetsRegisterQueryKeys.all(scope) }),
    [queryClient, scope],
  );
  const runAction = useCallback(
    async <T,>(
      intent: string,
      pending: boolean,
      exec: (key: string) => Promise<T>,
      successMsg: string,
      fallbackErr: string,
      toastId: string,
    ): Promise<boolean> => {
      if (pending) return false;
      const key = keysRef.current[intent] ?? (keysRef.current[intent] = createIdempotencyKey());
      try {
        await exec(key);
        delete keysRef.current[intent];
        toast.success(successMsg, { id: toastId });
        return true;
      } catch (err) {
        toast.error(
          resolveAdminAssetsRegisterErrorMessage(err, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: fallbackErr }),
          { id: `${toastId}-err` },
        );
        return false;
      }
    },
    [t],
  );

  const createMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: CreateAssetPayload; idempotencyKey: string }) =>
      createAdminAsset(payload, idempotencyKey),
    onSuccess: invalidate,
  });
  const amcMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: UpdateAmcPayload; idempotencyKey: string }) =>
      updateAdminAssetAmc(payload, idempotencyKey),
    onSuccess: invalidate,
  });
  const updateMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: UpdateAssetPayload; idempotencyKey: string }) =>
      updateAdminAsset(payload, idempotencyKey),
    onSuccess: invalidate,
  });
  const deleteMutation = useMutation({
    mutationFn: ({ assetId, idempotencyKey }: { assetId: string; idempotencyKey: string }) =>
      deleteAdminAsset(assetId, idempotencyKey),
    onSuccess: invalidate,
  });

  const handleCreateAsset = useCallback(
    (payload: CreateAssetPayload) => runAction(
      `create:${JSON.stringify(payload)}`,
      createMutation.isPending,
      (idempotencyKey) => createMutation.mutateAsync({ payload, idempotencyKey }),
      t('MODAL_ADD.SUCCESS_TOAST', { code: payload.assetCode }),
      t('MODAL_ADD.ERROR_TOAST'),
      `asset-create-${payload.assetCode}`,
    ),
    [createMutation, runAction, t],
  );
  const handleUpdateAmc = useCallback(
    (payload: UpdateAmcPayload) => runAction(
      `amc:${JSON.stringify(payload)}`,
      amcMutation.isPending,
      (idempotencyKey) => amcMutation.mutateAsync({ payload, idempotencyKey }),
      t('MODAL_AMC.SUCCESS_TOAST', { name: payload.amcVendorName }),
      t('MODAL_AMC.ERROR_TOAST'),
      `asset-amc-${payload.assetId}`,
    ),
    [amcMutation, runAction, t],
  );
  const handleUpdateAsset = useCallback(
    (payload: UpdateAssetPayload) => runAction(
      `update:${JSON.stringify(payload)}`,
      updateMutation.isPending,
      (idempotencyKey) => updateMutation.mutateAsync({ payload, idempotencyKey }),
      'Asset updated successfully.',
      'Failed to update asset.',
      `asset-update-${payload.assetId}`,
    ),
    [runAction, updateMutation],
  );
  const handleDeleteAsset = useCallback(
    (assetId: string) => runAction(
      `delete:${assetId}`,
      deleteMutation.isPending,
      (idempotencyKey) => deleteMutation.mutateAsync({ assetId, idempotencyKey }),
      'Asset removed from register.',
      'Failed to delete asset.',
      `asset-delete-${assetId}`,
    ),
    [deleteMutation, runAction],
  );

  return {
    isSubmitting: createMutation.isPending || amcMutation.isPending || updateMutation.isPending || deleteMutation.isPending,
    handleCreateAsset,
    handleUpdateAmc,
    handleUpdateAsset,
    handleDeleteAsset,
  };
}
