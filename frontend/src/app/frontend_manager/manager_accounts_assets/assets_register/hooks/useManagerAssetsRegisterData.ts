'use client';
// DATA FLOW: assets_register page -> this hook (TanStack Query v5) -> assets_register.api -> backend; reconciles asset CRUD authoritatively.

import { createManagerAsset, deleteManagerAsset, fetchManagerAssetsRegister, updateManagerAssetStatus } from '@/app/frontend_manager/manager_accounts_assets/assets_register/api/manager_assets_register.api';
import { MANAGER_ASSETS_REGISTER_QUERY_KEYS } from '@/app/frontend_manager/manager_accounts_assets/assets_register/api/manager_assets_register.query_keys';
import type { ManagerAssetsRegisterAsset } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';

export function useManagerAssetsRegisterData(libraryId?: string) {
  const queryClient = useQueryClient();
  const listKey = MANAGER_ASSETS_REGISTER_QUERY_KEYS.list(libraryId);
  const createKeyRef = useRef<string | null>(null);
  const statusKeyRef = useRef<string | null>(null);
  const deleteKeyRef = useRef<string | null>(null);

  const query = useQuery({
    queryKey: listKey,
    queryFn: async () => {
      const res = await fetchManagerAssetsRegister();
      if (!res.success) throw new Error(res.message || 'Failed to load assets register.');
      return res.data;
    },
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (query.isError && query.error) {
      toast.error(query.error instanceof Error ? query.error.message : 'Failed to load assets register.', { id: 'manager-assets-fetch-error' });
    }
  }, [query.isError, query.error]);

  const createMutation = useMutation({
    mutationFn: async (pendingNewAsset: ManagerAssetsRegisterAsset) => {
      const key = createKeyRef.current ?? createIdempotencyKey();
      createKeyRef.current = key;
      const branchId = (pendingNewAsset as { branchId?: string }).branchId ?? libraryId;
      const res = await createManagerAsset({
        ...(branchId ? { branchId } : {}),
        name: pendingNewAsset.name,
        category: pendingNewAsset.category,
        locationWithinBranch: pendingNewAsset.location || undefined,
        purchaseDate: pendingNewAsset.purchaseDate || undefined,
        purchaseCostMinor: Math.max(0, Math.round(Number(pendingNewAsset.purchaseValue || 0))),
      }, key);
      if (!res.success) throw new Error(res.message || 'Failed to register asset');
      return res.data;
    },
    onSuccess: (created) => {
      createKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: MANAGER_ASSETS_REGISTER_QUERY_KEYS.all });
      toast.success(`Asset "${created.name}" successfully added to Library Register!`, { id: `manager-assets-add-${created.id}` });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to register asset', { id: 'manager-assets-create-error' });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async (targetAsset: ManagerAssetsRegisterAsset) => {
      const key = statusKeyRef.current ?? createIdempotencyKey();
      statusKeyRef.current = key;
      const nextStatus: ManagerAssetsRegisterAsset['status'] = targetAsset.status === 'active' ? 'maintenance' : 'active';
      const res = await updateManagerAssetStatus(targetAsset.backendId ?? String(targetAsset.id), nextStatus === 'active' ? 'WORKING' : 'MAINTENANCE', key);
      if (!res.success) throw new Error(res.message || 'Failed to update asset status');
      return { targetAsset, nextStatus };
    },
    onSuccess: ({ targetAsset, nextStatus }) => {
      statusKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: MANAGER_ASSETS_REGISTER_QUERY_KEYS.all });
      toast.success(`Asset "${targetAsset.name}" moved to ${nextStatus === 'active' ? 'ACTIVE & OPERATIONAL' : 'UNDER MAINTENANCE'}!`, { id: `manager-assets-status-${targetAsset.id}` });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update asset status', { id: 'manager-assets-status-error' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (target: ManagerAssetsRegisterAsset) => {
      const key = deleteKeyRef.current ?? createIdempotencyKey();
      deleteKeyRef.current = key;
      const res = await deleteManagerAsset(target.backendId ?? String(target.id), key);
      if (!res.success) throw new Error(res.message || 'Failed to delete asset');
      return target;
    },
    onSuccess: (target) => {
      deleteKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: MANAGER_ASSETS_REGISTER_QUERY_KEYS.all });
      toast.success(`Asset record for "${target.name}" has been removed from register.`, { id: `manager-assets-del-${target.id}` });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to delete asset', { id: 'manager-assets-delete-error' });
    },
  });

  const assets = query.data ?? [];

  const confirmAddAsset = useCallback(async (pendingNewAsset: ManagerAssetsRegisterAsset): Promise<boolean> => {
    try { createKeyRef.current = createIdempotencyKey(); await createMutation.mutateAsync(pendingNewAsset); return true; } catch { return false; }
  }, [createMutation]);

  const toggleAssetStatus = useCallback(async (targetAsset: ManagerAssetsRegisterAsset): Promise<ManagerAssetsRegisterAsset['status'] | null> => {
    try { statusKeyRef.current = createIdempotencyKey(); return (await statusMutation.mutateAsync(targetAsset)).nextStatus; } catch { return null; }
  }, [statusMutation]);

  const removeAsset = useCallback(async (assetId: number) => {
    const target = assets.find((a) => a.id === assetId);
    if (!target) return;
    try { deleteKeyRef.current = createIdempotencyKey(); await deleteMutation.mutateAsync(target); } catch { /* Handled via onError */ }
  }, [assets, deleteMutation]);

  return { assets, isLoading: query.isPending, isError: query.isError, refetch: query.refetch, confirmAddAsset, toggleAssetStatus, removeAsset };
}
