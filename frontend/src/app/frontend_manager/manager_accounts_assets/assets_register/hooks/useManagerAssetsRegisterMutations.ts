'use client';
// RESPONSIBILITY: CRUD mutations for assets_register with pure UUIDv4 Idempotency-Key retries and localized toasts.

import {
  createManagerAsset,
  deleteManagerAsset,
  updateManagerAsset,
  updateManagerAssetStatus,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/api/manager_assets_register.api';
import {
  MANAGER_ASSETS_REGISTER_QUERY_KEYS,
  type ManagerAssetsRegisterQueryTenantScope,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/api/manager_assets_register.query_keys';
import { useManagerAssetsRegisterExport } from '@/app/frontend_manager/manager_accounts_assets/assets_register/hooks/useManagerAssetsRegisterExport';
import type {
  ManagerAssetsRegisterAsset,
  ManagerAssetsRegisterUpdatePayload,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';
import {
  resolveAssetRegisterErrorMessage,
  type AssetRegisterErrorKey,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/utils/ManagerAssetsRegisterErrorHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { toast } from 'sonner';

type TargetKey = { id: string; key: string };
type StatusTargetKey = { id: string; status: string; key: string };
type CreateTargetKey = { fingerprint: string; key: string };

export function useManagerAssetsRegisterMutations(
  assets: ManagerAssetsRegisterAsset[],
  scope: ManagerAssetsRegisterQueryTenantScope,
) {
  const tUi = useTranslations('manager.manager_assets_register.ui');
  const tErrors = useTranslations('manager.manager_assets_register.errors');
  const queryClient = useQueryClient();
  const scopedRoot = MANAGER_ASSETS_REGISTER_QUERY_KEYS.scopedAll(scope);
  // Matches assets_maintenance query-key prefix without cross-submodule import (Rule 63).
  const maintenanceScopedRoot = [
    'manager',
    'accounts_assets',
    'assets_maintenance',
    'scope',
    scope.tenantId ?? 'unknown-tenant',
    scope.branchId ?? 'active',
  ] as const;
  const { exportServerCsv, isExportingCsv } = useManagerAssetsRegisterExport(scope);

  const createKeyRef = useRef<CreateTargetKey | null>(null);
  const statusKeyRef = useRef<StatusTargetKey | null>(null);
  const editKeyRef = useRef<CreateTargetKey | null>(null);
  const deleteKeyRef = useRef<TargetKey | null>(null);

  const errMsg = useCallback(
    (err: unknown) => resolveAssetRegisterErrorMessage(err, (k: AssetRegisterErrorKey) => tErrors(k)),
    [tErrors],
  );

  const createMutation = useMutation({
    mutationFn: async (asset: ManagerAssetsRegisterAsset) => {
      const branchId = asset.branchId ?? scope.branchId;
      const statusMap: Record<ManagerAssetsRegisterAsset['status'], string> = {
        active: 'OPERATIONAL',
        maintenance: 'UNDER_REPAIR',
        disposed: 'DISPOSED',
      };
      const payload = {
        ...(branchId ? { branchId } : {}),
        name: asset.name,
        category: asset.category,
        locationWithinBranch: asset.location || undefined,
        purchaseDate: asset.purchaseDate || undefined,
        ...(asset.warrantyExpiryDate ? { warrantyExpiryDate: asset.warrantyExpiryDate } : {}),
        purchaseCostMinor: Math.max(0, Math.round(Number(asset.purchaseValue || 0))),
        ...(asset.currency ? { currency: asset.currency } : {}),
        status: statusMap[asset.status] ?? 'OPERATIONAL',
        ...(asset.vendorName ? { vendorName: asset.vendorName } : {}),
        ...(asset.serialNumber ? { serialNumber: asset.serialNumber } : {}),
        ...(asset.notes ? { notes: asset.notes } : {}),
      };
      const fingerprint = JSON.stringify(payload);
      if (!createKeyRef.current || createKeyRef.current.fingerprint !== fingerprint) {
        createKeyRef.current = { fingerprint, key: createIdempotencyKey() };
      }
      const res = await createManagerAsset(payload, createKeyRef.current.key);
      if (!res.success) throw res;
      return res.data;
    },
    onSuccess: (created) => {
      createKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: scopedRoot });
      if (created.status === 'maintenance') {
        void queryClient.invalidateQueries({ queryKey: maintenanceScopedRoot });
      }
      toast.success(tUi('toast_asset_added', { name: created.name }), { id: `manager-assets-add-${created.id}` });
    },
    onError: (err) => toast.error(errMsg(err), { id: 'manager-assets-create-error' }),
  });

  const statusMutation = useMutation({
    mutationFn: async (vars: { target: ManagerAssetsRegisterAsset; desiredStatus?: ManagerAssetsRegisterAsset['status'] }) => {
      const { target, desiredStatus } = vars;
      const targetId = target.backendId ?? String(target.id);
      const nextStatus: ManagerAssetsRegisterAsset['status'] =
        desiredStatus ?? (target.status === 'active' ? 'maintenance' : 'active');
      const backendStatus =
        nextStatus === 'disposed' ? 'DISPOSED' : nextStatus === 'active' ? 'OPERATIONAL' : 'UNDER_REPAIR';
      if (!statusKeyRef.current || statusKeyRef.current.id !== targetId || statusKeyRef.current.status !== backendStatus) {
        statusKeyRef.current = { id: targetId, status: backendStatus, key: createIdempotencyKey() };
      }
      const res = await updateManagerAssetStatus(targetId, backendStatus, statusKeyRef.current.key);
      if (!res.success) throw res;
      return { target, nextStatus, updated: res.data };
    },
    onSuccess: ({ target, nextStatus }) => {
      statusKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: scopedRoot });
      if (nextStatus === 'maintenance' || target.status === 'maintenance') {
        void queryClient.invalidateQueries({ queryKey: maintenanceScopedRoot });
      }
      const msgKey =
        nextStatus === 'disposed'
          ? 'toast_asset_disposed'
          : nextStatus === 'active'
            ? 'toast_asset_restored'
            : 'toast_asset_maintenance';
      toast.success(tUi(msgKey, { name: target.name }), { id: `manager-assets-status-${target.id}` });
    },
    onError: (err) => toast.error(errMsg(err), { id: 'manager-assets-status-error' }),
  });

  const editMutation = useMutation({
    mutationFn: async (vars: { target: ManagerAssetsRegisterAsset; patch: ManagerAssetsRegisterUpdatePayload }) => {
      const targetId = vars.target.backendId ?? String(vars.target.id);
      const fingerprint = JSON.stringify({ targetId, ...vars.patch });
      if (!editKeyRef.current || editKeyRef.current.fingerprint !== fingerprint) {
        editKeyRef.current = { fingerprint, key: createIdempotencyKey() };
      }
      const res = await updateManagerAsset(targetId, vars.patch, editKeyRef.current.key);
      if (!res.success) throw res;
      return { target: vars.target, updated: res.data };
    },
    onSuccess: ({ target, updated }) => {
      editKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: scopedRoot });
      if (updated.status === 'maintenance' || target.status === 'maintenance') {
        void queryClient.invalidateQueries({ queryKey: maintenanceScopedRoot });
      }
      toast.success(tUi('toast_asset_updated', { name: updated.name }), { id: `manager-assets-edit-${updated.id}` });
    },
    onError: (err) => toast.error(errMsg(err), { id: 'manager-assets-edit-error' }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (target: ManagerAssetsRegisterAsset) => {
      const targetId = target.backendId ?? String(target.id);
      if (!deleteKeyRef.current || deleteKeyRef.current.id !== targetId) {
        deleteKeyRef.current = { id: targetId, key: createIdempotencyKey() };
      }
      const res = await deleteManagerAsset(targetId, deleteKeyRef.current.key);
      if (!res.success) throw res;
      return target;
    },
    onSuccess: (target) => {
      deleteKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: scopedRoot });
      toast.success(tUi('toast_asset_deleted', { name: target.name }), { id: `manager-assets-del-${target.id}` });
    },
    onError: (err) => toast.error(errMsg(err), { id: 'manager-assets-delete-error' }),
  });

  const confirmAddAsset = useCallback(async (asset: ManagerAssetsRegisterAsset) => {
    try { await createMutation.mutateAsync(asset); return true; } catch { return false; }
  }, [createMutation]);

  const toggleAssetStatus = useCallback(async (asset: ManagerAssetsRegisterAsset, desiredStatus?: ManagerAssetsRegisterAsset['status']) => {
    try { return (await statusMutation.mutateAsync({ target: asset, desiredStatus })).nextStatus; } catch { return null; }
  }, [statusMutation]);

  const updateAssetDetails = useCallback(async (asset: ManagerAssetsRegisterAsset, patch: ManagerAssetsRegisterUpdatePayload) => {
    try { return (await editMutation.mutateAsync({ target: asset, patch })).updated; } catch { return null; }
  }, [editMutation]);

  const removeAsset = useCallback(async (assetId: number) => {
    const target = assets.find((a) => a.id === assetId);
    if (!target) return false;
    try { await deleteMutation.mutateAsync(target); return true; } catch { return false; }
  }, [assets, deleteMutation]);

  return {
    confirmAddAsset, toggleAssetStatus, updateAssetDetails, removeAsset, exportServerCsv,
    isCreating: createMutation.isPending,
    isUpdatingStatus: statusMutation.isPending || editMutation.isPending,
    isEditing: editMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isExportingCsv,
  };
}
