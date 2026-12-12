'use client';
// DATA FLOW: assets_register page -> this hook -> assets_register.api -> backend; reconciles asset CRUD authoritatively.

import {
  createManagerAsset,
  deleteManagerAsset,
  fetchManagerAssetsRegister,
  updateManagerAssetStatus,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/api/manager_assets_register.api';
import {
  MANAGER_ACCOUNTING_SAMPLE_ASSETS,
  type ManagerAssetsRegisterAsset,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/hooks/ManagerAssetsRegisterDemoRepository';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

export function useManagerAssetsRegisterData(isDemoMode: boolean) {
  const [assets, setAssets] = useState<ManagerAssetsRegisterAsset[]>(() =>
    isDemoMode ? (MANAGER_ACCOUNTING_SAMPLE_ASSETS as ManagerAssetsRegisterAsset[]) : [],
  );

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchManagerAssetsRegister()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load assets register.', { id: 'manager-assets-fetch-error' });
          return;
        }
        const rows = Array.isArray(res.data)
          ? res.data
          : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
            ? (res.data as { items: unknown[] }).items
            : [];
        setAssets(rows as ManagerAssetsRegisterAsset[]);
      })
      .catch((err) => {
        if (active) {
          setAssets([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load assets register.', { id: 'manager-assets-fetch-error' });
        }
      });
    return () => { active = false; };
  }, [isDemoMode]);

  const confirmAddAsset = useCallback(async (pendingNewAsset: ManagerAssetsRegisterAsset): Promise<boolean> => {
    let createdAsset = pendingNewAsset;
    if (!isDemoMode) {
      try {
        const res = await createManagerAsset({
          branchId: String((pendingNewAsset as { branchId?: string }).branchId || '00000000-0000-4000-8000-000000000020'),
          name: pendingNewAsset.name,
          category: pendingNewAsset.category,
          locationWithinBranch: pendingNewAsset.location || undefined,
          purchaseDate: pendingNewAsset.purchaseDate || undefined,
          purchaseCostMinor: Math.max(0, Math.round(Number(pendingNewAsset.purchaseValue || 0))),
        });
        if (!res.success) {
          toast.error(res.message || 'Failed to register asset', { id: 'manager-assets-create-error' });
          return false;
        }
        if (res.data && typeof res.data === 'object' && 'id' in res.data) {
          createdAsset = { ...pendingNewAsset, id: ((res.data as Record<string, unknown>).id as number) || pendingNewAsset.id };
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to register asset', { id: 'manager-assets-create-error' });
        return false;
      }
    }
    setAssets((prev) => [createdAsset, ...prev]);
    toast.success(`Asset "${createdAsset.name}" successfully added to Library Register!`, { id: `manager-assets-add-${createdAsset.id}` });
    return true;
  }, [isDemoMode]);

  const toggleAssetStatus = useCallback(async (targetAsset: ManagerAssetsRegisterAsset): Promise<ManagerAssetsRegisterAsset['status'] | null> => {
    const nextStatus = targetAsset.status === 'active' ? 'maintenance' : 'active';
    if (!isDemoMode) {
      try {
        const res = await updateManagerAssetStatus(String(targetAsset.id), nextStatus === 'active' ? 'WORKING' : 'MAINTENANCE');
        if (!res.success) {
          toast.error(res.message || 'Failed to update asset status', { id: 'manager-assets-status-error' });
          return null;
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update asset status', { id: 'manager-assets-status-error' });
        return null;
      }
    }
    setAssets((prev) => prev.map((a) => (a.id === targetAsset.id ? { ...a, status: nextStatus } : a)));
    toast.success(`Asset "${targetAsset.name}" moved to ${nextStatus === 'active' ? 'ACTIVE & OPERATIONAL' : 'UNDER MAINTENANCE'}!`, {
      id: `manager-assets-status-${targetAsset.id}`,
    });
    return nextStatus;
  }, [isDemoMode]);

  const removeAsset = useCallback(async (assetId: number) => {
    const target = assets.find((a) => a.id === assetId);
    if (!target) return;
    if (!isDemoMode) {
      try {
        const res = await deleteManagerAsset(String(assetId));
        if (!res.success) {
          toast.error(res.message || 'Failed to delete asset', { id: 'manager-assets-delete-error' });
          return;
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to delete asset', { id: 'manager-assets-delete-error' });
        return;
      }
    }
    setAssets((prev) => prev.filter((a) => a.id !== assetId));
    toast.success(`Asset record for "${target.name}" has been removed from register.`, { id: `manager-assets-del-${assetId}` });
  }, [assets, isDemoMode]);

  return { assets, confirmAddAsset, toggleAssetStatus, removeAsset };
}
