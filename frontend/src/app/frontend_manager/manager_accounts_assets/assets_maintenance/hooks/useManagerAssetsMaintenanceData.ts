'use client';
// DATA FLOW: assets_maintenance views -> these hooks -> assets_maintenance.api -> backend; reconciles orders & asset options authoritatively.

import {
  createManagerAssetsMaintenanceOrder,
  fetchManagerAssetsMaintenance,
  fetchManagerMaintenanceAssets,
  updateManagerAssetsMaintenanceStatus,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/api/manager_assets_maintenance.api';
import type { MaintenanceLogItem, MaintenancePriority, MaintenanceType } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceTable';
import { MANAGER_ASSETS_MAINTENANCE_DEMO_ASSETS } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/config/manager_assets_maintenance.demo_data';
import { getManagerAssetsMaintenanceSampleLogs } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/hooks/ManagerAssetsMaintenanceDemoRepository';
import { formatMaintenanceMinorInr } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/utils/ManagerAssetsMaintenanceExportHelpers';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

const INITIAL_LOGS: MaintenanceLogItem[] = (getManagerAssetsMaintenanceSampleLogs() as MaintenanceLogItem[]).map((log, idx) => ({
  ...log,
  priority: (['urgent', 'routine', 'emergency', 'routine', 'routine'][idx] || 'routine') as MaintenancePriority,
  type: (['preventive', 'breakdown', 'breakdown', 'preventive', 'preventive'][idx] || 'preventive') as MaintenanceType,
}));

function extractRows(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  return data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items) ? (data as { items: unknown[] }).items : [];
}

export function useManagerAssetsMaintenanceData(isDemoMode: boolean) {
  const [logsList, setLogsList] = useState<MaintenanceLogItem[]>(() => (isDemoMode ? INITIAL_LOGS : []));

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchManagerAssetsMaintenance()
      .then((res) => {
        if (!active) return;
        if (!res.success) { toast.error(res.message || 'Failed to load maintenance orders.', { id: 'manager-maintenance-fetch-error' }); return; }
        setLogsList(extractRows(res.data) as MaintenanceLogItem[]);
      })
      .catch((err) => {
        if (active) { setLogsList([]); toast.error(err instanceof Error ? err.message : 'Failed to load maintenance orders.', { id: 'manager-maintenance-fetch-error' }); }
      });
    return () => { active = false; };
  }, [isDemoMode]);

  const createOrder = useCallback(async (newLog: MaintenanceLogItem) => {
    let createdLog = newLog;
    if (!isDemoMode) {
      try {
        const res = await createManagerAssetsMaintenanceOrder({
          assetId: String((newLog as { assetId?: string }).assetId || newLog.id),
          issue: newLog.issue,
          scheduledDate: newLog.scheduledDate || undefined,
          vendorName: newLog.vendor || undefined,
          costMinor: Math.max(0, Math.round(Number(newLog.cost || 0))),
        });
        if (!res.success) { toast.error(res.message || 'Failed to create maintenance order', { id: 'manager-maintenance-create-error' }); return; }
        if (res.data && typeof res.data === 'object' && 'id' in res.data) createdLog = { ...newLog, id: ((res.data as Record<string, unknown>).id as number) || newLog.id };
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to create maintenance order', { id: 'manager-maintenance-create-error' });
        return;
      }
    }
    setLogsList((prev) => [createdLog, ...prev]);
    const msg = createdLog.cost > 0 && createdLog.autoPostToExpenses !== false
      ? `Maintenance order logged & expense of ${formatMaintenanceMinorInr(createdLog.cost)} automatically posted to Operating Expenses (${createdLog.expensePaymentSource === 'bank_direct' ? 'Bank Account' : 'Petty Cash Float'})!`
      : `Maintenance request for "${createdLog.assetName}" logged successfully.`;
    toast.success(msg, { id: `manager-maintenance-create-${createdLog.id}` });
  }, [isDemoMode]);

  const updateOrderStatus = useCallback(async (logItem: MaintenanceLogItem, nextStatus: string): Promise<boolean> => {
    if (!isDemoMode) {
      const backendStatus = nextStatus === 'completed' ? 'COMPLETED' : nextStatus === 'in-progress' ? 'IN_PROGRESS' : 'PENDING';
      try {
        const res = await updateManagerAssetsMaintenanceStatus(String(logItem.id), backendStatus);
        if (!res.success) { toast.error(res.message || 'Failed to update maintenance status', { id: 'manager-maintenance-status-error' }); return false; }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update maintenance status', { id: 'manager-maintenance-status-error' });
        return false;
      }
    }
    setLogsList((prev) => prev.map((l) => (l.id === logItem.id ? { ...l, status: nextStatus as MaintenanceLogItem['status'] } : l)));
    toast.success(`Work order for "${logItem.assetName}" updated to ${nextStatus.toUpperCase()}!`, { id: `manager-maintenance-status-${logItem.id}` });
    return true;
  }, [isDemoMode]);

  const deleteOrder = useCallback((logId: number) => {
    const target = logsList.find((l) => l.id === logId);
    if (!target) return;
    setLogsList((prev) => prev.filter((l) => l.id !== logId));
    toast.success(`Maintenance record for "${target.assetName}" has been removed.`, { id: `manager-maintenance-del-${logId}` });
  }, [logsList]);

  return { logsList, createOrder, updateOrderStatus, deleteOrder };
}

export function useManagerMaintenanceAssetOptions(isOpen: boolean, isDemoMode: boolean) {
  const [liveAssets, setLiveAssets] = useState<Array<{ name: string; category: string; location: string; status: string }>>([]);

  useEffect(() => {
    if (!isOpen || isDemoMode) return;
    let active = true;
    void fetchManagerMaintenanceAssets()
      .then((res) => {
        if (!active) return;
        if (!res.success || !res.data) { toast.error(res.message || 'Failed to load branch assets.', { id: 'manager-maintenance-assets-error' }); return; }
        setLiveAssets(extractRows(res.data).map((raw) => {
          const r = raw as Record<string, unknown>;
          return { name: String(r.name ?? 'Asset'), category: String(r.category ?? 'Equipment'), location: String(r.locationWithinBranch ?? r.location ?? 'Main Hall'), status: String(r.status ?? 'Operational') };
        }));
      })
      .catch((err) => { if (active) toast.error(err instanceof Error ? err.message : 'Failed to load branch assets.', { id: 'manager-maintenance-assets-error' }); });
    return () => { active = false; };
  }, [isOpen, isDemoMode]);

  return isDemoMode ? MANAGER_ASSETS_MAINTENANCE_DEMO_ASSETS : liveAssets;
}
