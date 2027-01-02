'use client';
// RESPONSIBILITY: Idempotent create, status-transition, delete, and server CSV export mutations.
import { MANAGER_MAINTENANCE_HTTP_STATUS } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/constants/ManagerAssetsMaintenanceConstants';
import {
  createManagerAssetsMaintenanceOrder,
  deleteManagerAssetsMaintenanceOrder,
  exportManagerAssetsMaintenanceReport,
  updateManagerAssetsMaintenanceStatus,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/api/manager_assets_maintenance.api';
import {
  MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS,
  type ManagerAssetsMaintenanceQueryTenantScope,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/api/manager_assets_maintenance.query_keys';
import type { MaintenanceLogItem } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/types/ManagerAssetsMaintenanceTypes';
import {
  MaintenanceDomainError,
  resolveMaintenanceErrorMessage,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/utils/ManagerAssetsMaintenanceErrorHelpers';
import { downloadServerMaintenanceCsv } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/utils/ManagerAssetsMaintenanceExportHelpers';
import { StatusCodes } from 'http-status-codes';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { toast } from '@/lib/toast';

interface Params {
  sessionScope: ManagerAssetsMaintenanceQueryTenantScope;
  logsList: readonly MaintenanceLogItem[];
}

const extractSafeMaintenanceDetail = (res: { statusCode?: number; message?: unknown }): string | undefined => {
  const status = res.statusCode ?? 0;
  if (
    status !== MANAGER_MAINTENANCE_HTTP_STATUS.BAD_REQUEST &&
    status !== MANAGER_MAINTENANCE_HTTP_STATUS.FORBIDDEN &&
    status !== MANAGER_MAINTENANCE_HTTP_STATUS.NOT_FOUND &&
    status !== MANAGER_MAINTENANCE_HTTP_STATUS.CONFLICT &&
    status !== StatusCodes.UNPROCESSABLE_ENTITY
  ) {
    return undefined;
  }
  const resolved = resolveSafeApiErrorMessage(typeof res.message === 'string' ? res.message : undefined, status, '');
  return resolved || undefined;
};

export function useManagerAssetsMaintenanceMutations({ sessionScope, logsList }: Params) {
  const queryClient = useQueryClient();
  const tUi = useTranslations('manager.manager_assets_maintenance.ui');
  const tErrors = useTranslations('manager.manager_assets_maintenance.errors');
  const createKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const statusKeyRef = useRef<{ id: string; status: string; key: string } | null>(null);
  const deleteKeyRef = useRef<{ id: string; key: string } | null>(null);
  const pendingExpenseModeRef = useRef<Map<string, 'CASH' | 'BANK'>>(new Map());

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS.scopedAll(sessionScope) }),
      queryClient.invalidateQueries({ queryKey: ['manager', 'accounts_assets', 'assets_register'] }),
      queryClient.invalidateQueries({ queryKey: ['manager', 'accounts_assets', 'expenses'] }),
    ]);
  };
  const createMutation = useMutation({
    mutationFn: async (newLog: MaintenanceLogItem) => {
      const wantAutoPost = Boolean(newLog.cost > 0 && newLog.autoPostToExpenses !== false);
      const payload = {
        assetId: String(newLog.assetId ?? newLog.id), issue: newLog.issue, scheduledDate: newLog.scheduledDate || undefined,
        vendorName: newLog.vendor || undefined, costMinor: Math.max(0, Math.round(Number(newLog.cost || 0))),
        ...(newLog.priority ? { priority: newLog.priority.toUpperCase() as 'ROUTINE' | 'URGENT' | 'EMERGENCY' } : {}),
        ...(newLog.type ? { maintenanceType: newLog.type.toUpperCase() as 'PREVENTIVE' | 'BREAKDOWN' | 'INSPECTION' } : {}),
        autoPostToExpenses: wantAutoPost,
        ...(wantAutoPost ? { expensePaymentSource: (newLog.expensePaymentSource === 'bank_direct' ? 'BANK_DIRECT' : 'PETTY_CASH') as 'PETTY_CASH' | 'BANK_DIRECT' } : {}),
      };
      const fingerprint = JSON.stringify(payload);
      if (!createKeyRef.current || createKeyRef.current.fingerprint !== fingerprint) createKeyRef.current = { fingerprint, key: createIdempotencyKey() };
      const res = await createManagerAssetsMaintenanceOrder(payload, createKeyRef.current.key);
      if (!res.success) throw new MaintenanceDomainError(res.errorCode, res.statusCode, extractSafeMaintenanceDetail(res));
      return { newLog, created: res.data };
    },
    onSuccess: async ({ newLog, created }) => {
      createKeyRef.current = null;
      const ticketKey = created.backendId ?? String(created.id);
      if (newLog.cost > 0 && newLog.autoPostToExpenses !== false && newLog.expensePaymentSource) {
        pendingExpenseModeRef.current.set(ticketKey, newLog.expensePaymentSource === 'bank_direct' ? 'BANK' : 'CASH');
      }
      const msg = newLog.cost > 0 && newLog.autoPostToExpenses !== false ? tUi('toast_created_pending_expense', { assetName: newLog.assetName }) : tUi('toast_created', { assetName: newLog.assetName });
      toast.success(msg, { id: `manager-maintenance-create-${ticketKey}` });
      await invalidate();
    },
  });

  const statusMutation = useMutation({
    mutationFn: async (vars: { logItem: MaintenanceLogItem; nextStatus: string; mode?: string; options?: { costMinor?: number; autoPostToExpenses?: boolean; isPettyCashRequest?: boolean } }) => {
      const idStr = vars.logItem.backendId ?? String(vars.logItem.id);
      const backendStatus = vars.nextStatus === 'completed' ? 'COMPLETED' : vars.nextStatus === 'in-progress' ? 'IN_PROGRESS' : 'PENDING';
      if (!statusKeyRef.current || statusKeyRef.current.id !== idStr || statusKeyRef.current.status !== backendStatus) statusKeyRef.current = { id: idStr, status: backendStatus, key: createIdempotencyKey() };
      const resolvedMode = vars.mode ?? (backendStatus === 'COMPLETED' ? (pendingExpenseModeRef.current.get(idStr) ?? (vars.logItem.expensePaymentSource === 'bank_direct' ? 'BANK' : undefined)) : undefined);
      const res = await updateManagerAssetsMaintenanceStatus(idStr, backendStatus, statusKeyRef.current.key, resolvedMode, vars.options);
      if (!res.success) throw new MaintenanceDomainError(res.errorCode, res.statusCode, extractSafeMaintenanceDetail(res));
      if (backendStatus === 'COMPLETED') pendingExpenseModeRef.current.delete(idStr);
      return vars;
    },
    onSuccess: async ({ logItem, nextStatus }) => {
      statusKeyRef.current = null;
      toast.success(tUi('toast_status_updated', { assetName: logItem.assetName, status: nextStatus.toUpperCase() }), { id: `manager-maintenance-status-${logItem.backendId ?? logItem.id}` });
      await invalidate();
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
      if (!res.success) throw new MaintenanceDomainError(res.errorCode, res.statusCode, extractSafeMaintenanceDetail(res));
      return { logId, idStr, assetName: target?.assetName ?? idStr };
    },
    onSuccess: async ({ idStr, assetName }) => {
      deleteKeyRef.current = null;
      toast.success(tUi('toast_deleted', { assetName }), { id: `manager-maintenance-del-${idStr}` });
      await invalidate();
    },
  });

  const exportCsvMutation = useMutation({
    mutationFn: async () => {
      const res = await exportManagerAssetsMaintenanceReport(sessionScope.branchId ? { branchId: sessionScope.branchId } : undefined);
      if (!res.success) throw new MaintenanceDomainError(res.errorCode, res.statusCode, extractSafeMaintenanceDetail(res));
      downloadServerMaintenanceCsv(res.data.filename, res.data.csv);
      return res.data;
    },
    onSuccess: (exported) => toast.success(tUi('toast_server_csv_exported', { count: exported.count }), { id: 'manager-maintenance-export-server-csv' }),
    onError: (err) => toast.error(resolveMaintenanceErrorMessage(err, tErrors), { id: 'manager-maintenance-export-server-csv-error' }),
  });

  const createOrder = useCallback(async (newLog: MaintenanceLogItem): Promise<boolean> => {
    try { await createMutation.mutateAsync(newLog); return true; }
    catch (err) { toast.error(resolveMaintenanceErrorMessage(err, tErrors), { id: 'manager-maintenance-create-error' }); return false; }
  }, [createMutation, tErrors]);

  const updateOrderStatus = useCallback(async (
    logItem: MaintenanceLogItem,
    nextStatus: string,
    mode?: string,
    options?: { costMinor?: number; autoPostToExpenses?: boolean; isPettyCashRequest?: boolean },
  ): Promise<boolean> => {
    try { await statusMutation.mutateAsync({ logItem, nextStatus, mode, options }); return true; }
    catch (err) { toast.error(resolveMaintenanceErrorMessage(err, tErrors), { id: 'manager-maintenance-status-error' }); return false; }
  }, [statusMutation, tErrors]);

  const deleteOrder = useCallback(async (logId: number): Promise<boolean> => {
    try { await deleteMutation.mutateAsync(logId); return true; }
    catch (err) { toast.error(resolveMaintenanceErrorMessage(err, tErrors), { id: 'manager-maintenance-delete-error' }); return false; }
  }, [deleteMutation, tErrors]);

  const exportServerCsv = useCallback(async (): Promise<boolean> => {
    try { await exportCsvMutation.mutateAsync(); return true; } catch { return false; }
  }, [exportCsvMutation]);

  return {
    createOrder, updateOrderStatus, deleteOrder, exportServerCsv,
    isCreating: createMutation.isPending, isUpdatingStatus: statusMutation.isPending,
    isDeleting: deleteMutation.isPending, isExportingCsv: exportCsvMutation.isPending,
  };
}
