'use client';
// DATA FLOW: Tenant scope -> TanStack Query v5 maintenance orders & asset options -> assets_maintenance.api -> backend.

import {
  createManagerAssetsMaintenanceOrder,
  deleteManagerAssetsMaintenanceOrder,
  fetchManagerAssetsMaintenance,
  fetchManagerMaintenanceAssets,
  updateManagerAssetsMaintenanceStatus,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/api/manager_assets_maintenance.api';
import { MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/api/manager_assets_maintenance.query_keys';
import type { MaintenanceLogItem } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceTable';
import { formatMaintenanceMinorInr } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/utils/ManagerAssetsMaintenanceExportHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { toast } from 'sonner';

export function useManagerAssetsMaintenanceData(libraryId?: string) {
  const queryClient = useQueryClient();
  const createKeyRef = useRef<string | null>(null);
  const statusKeyRef = useRef<{ id: string; key: string } | null>(null);
  const deleteKeyRef = useRef<{ id: string; key: string } | null>(null);
  const listKey = MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS.list(libraryId);

  const query = useQuery({
    queryKey: listKey,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async (): Promise<MaintenanceLogItem[]> => {
      const res = await fetchManagerAssetsMaintenance();
      if (!res.success) {
        const msg = res.message || 'Failed to load maintenance orders.';
        toast.error(msg, { id: 'manager-maintenance-fetch-error' });
        throw new Error(msg);
      }
      return res.data;
    },
  });

  const logsList = query.data ?? [];

  const createMutation = useMutation({
    mutationFn: async (newLog: MaintenanceLogItem) => {
      if (!createKeyRef.current) createKeyRef.current = createIdempotencyKey();
      const res = await createManagerAssetsMaintenanceOrder(
        {
          assetId: String((newLog as { assetId?: string }).assetId || newLog.id),
          issue: newLog.issue,
          scheduledDate: newLog.scheduledDate || undefined,
          vendorName: newLog.vendor || undefined,
          costMinor: Math.max(0, Math.round(Number(newLog.cost || 0))),
        },
        createKeyRef.current,
      );
      if (!res.success) throw new Error(res.message || 'Failed to create maintenance order');
      return { newLog, created: res.data };
    },
    onSuccess: async ({ newLog, created }) => {
      createKeyRef.current = null;
      const msg =
        newLog.cost > 0 && newLog.autoPostToExpenses !== false
          ? `Maintenance order logged & expense of ${formatMaintenanceMinorInr(newLog.cost)} automatically posted to Operating Expenses (${newLog.expensePaymentSource === 'bank_direct' ? 'Bank Account' : 'Petty Cash Float'})!`
          : `Maintenance request for "${newLog.assetName}" logged successfully.`;
      toast.success(msg, { id: `manager-maintenance-create-${created.id}` });
      await queryClient.invalidateQueries({ queryKey: MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS.all });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async (vars: { logItem: MaintenanceLogItem; nextStatus: string }) => {
      const idStr = vars.logItem.backendId ?? String(vars.logItem.id);
      if (!statusKeyRef.current || statusKeyRef.current.id !== idStr) {
        statusKeyRef.current = { id: idStr, key: createIdempotencyKey() };
      }
      const backendStatus =
        vars.nextStatus === 'completed' ? 'COMPLETED' : vars.nextStatus === 'in-progress' ? 'IN_PROGRESS' : 'PENDING';
      const res = await updateManagerAssetsMaintenanceStatus(idStr, backendStatus, statusKeyRef.current.key);
      if (!res.success) throw new Error(res.message || 'Failed to update maintenance status');
      return vars;
    },
    onSuccess: async ({ logItem, nextStatus }) => {
      statusKeyRef.current = null;
      toast.success(`Work order for "${logItem.assetName}" updated to ${nextStatus.toUpperCase()}!`, {
        id: `manager-maintenance-status-${logItem.id}`,
      });
      await queryClient.invalidateQueries({ queryKey: MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS.all });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (logId: number) => {
      const target = logsList.find((l) => l.id === logId);
      const idStr = target?.backendId ?? String(logId);
      if (!deleteKeyRef.current || deleteKeyRef.current.id !== idStr) {
        deleteKeyRef.current = { id: idStr, key: createIdempotencyKey() };
      }
      const res = await deleteManagerAssetsMaintenanceOrder(idStr, deleteKeyRef.current.key);
      if (!res.success) throw new Error(res.message || 'Failed to delete maintenance order');
      return { logId, assetName: target?.assetName ?? String(logId) };
    },
    onSuccess: async ({ logId, assetName }) => {
      deleteKeyRef.current = null;
      toast.success(`Maintenance record for "${assetName}" has been removed.`, {
        id: `manager-maintenance-del-${logId}`,
      });
      await queryClient.invalidateQueries({ queryKey: MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS.all });
    },
  });

  const createOrder = useCallback(
    async (newLog: MaintenanceLogItem): Promise<boolean> => {
      try {
        await createMutation.mutateAsync(newLog);
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to create maintenance order', {
          id: 'manager-maintenance-create-error',
        });
        return false;
      }
    },
    [createMutation],
  );

  const updateOrderStatus = useCallback(
    async (logItem: MaintenanceLogItem, nextStatus: string): Promise<boolean> => {
      try {
        await statusMutation.mutateAsync({ logItem, nextStatus });
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update maintenance status', {
          id: 'manager-maintenance-status-error',
        });
        return false;
      }
    },
    [statusMutation],
  );

  const deleteOrder = useCallback(
    async (logId: number): Promise<boolean> => {
      try {
        await deleteMutation.mutateAsync(logId);
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to delete maintenance order', {
          id: 'manager-maintenance-delete-error',
        });
        return false;
      }
    },
    [deleteMutation],
  );

  return {
    logsList,
    createOrder,
    updateOrderStatus,
    deleteOrder,
    refetchLogs: query.refetch,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error instanceof Error ? query.error.message : null,
  };
}

export function useManagerMaintenanceAssetOptions(isOpen: boolean, libraryId?: string) {
  const query = useQuery({
    queryKey: MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS.assets(libraryId),
    enabled: isOpen,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await fetchManagerMaintenanceAssets();
      if (!res.success) {
        const msg = res.message || 'Failed to load branch assets.';
        toast.error(msg, { id: 'manager-maintenance-assets-error' });
        throw new Error(msg);
      }
      return res.data;
    },
  });

  return query.data ?? [];
}
