'use client';
// DATA FLOW: assets_maintenance views -> these hooks -> assets_maintenance.api -> backend; reconciles orders & asset options authoritatively.

import {
  createManagerAssetsMaintenanceOrder,
  fetchManagerAssetsMaintenance,
  fetchManagerMaintenanceAssets,
  updateManagerAssetsMaintenanceStatus,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/api/manager_assets_maintenance.api';
import type { MaintenanceLogItem } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceTable';
import { formatMaintenanceMinorInr } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/utils/ManagerAssetsMaintenanceExportHelpers';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

function extractRows(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  return data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items) ? (data as { items: unknown[] }).items : [];
}

export function useManagerAssetsMaintenanceData() {
  const [logsList, setLogsList] = useState<MaintenanceLogItem[]>([]);

  useEffect(() => {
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
  }, []);

  const createOrder = useCallback(async (newLog: MaintenanceLogItem) => {
    let createdLog = newLog;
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
    setLogsList((prev) => [createdLog, ...prev]);
    const msg = createdLog.cost > 0 && createdLog.autoPostToExpenses !== false
      ? `Maintenance order logged & expense of ${formatMaintenanceMinorInr(createdLog.cost)} automatically posted to Operating Expenses (${createdLog.expensePaymentSource === 'bank_direct' ? 'Bank Account' : 'Petty Cash Float'})!`
      : `Maintenance request for "${createdLog.assetName}" logged successfully.`;
    toast.success(msg, { id: `manager-maintenance-create-${createdLog.id}` });
  }, []);

  const updateOrderStatus = useCallback(async (logItem: MaintenanceLogItem, nextStatus: string): Promise<boolean> => {
    const backendStatus = nextStatus === 'completed' ? 'COMPLETED' : nextStatus === 'in-progress' ? 'IN_PROGRESS' : 'PENDING';
    try {
      const res = await updateManagerAssetsMaintenanceStatus(String(logItem.id), backendStatus);
      if (!res.success) { toast.error(res.message || 'Failed to update maintenance status', { id: 'manager-maintenance-status-error' }); return false; }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update maintenance status', { id: 'manager-maintenance-status-error' });
      return false;
    }
    setLogsList((prev) => prev.map((l) => (l.id === logItem.id ? { ...l, status: nextStatus as MaintenanceLogItem['status'] } : l)));
    toast.success(`Work order for "${logItem.assetName}" updated to ${nextStatus.toUpperCase()}!`, { id: `manager-maintenance-status-${logItem.id}` });
    return true;
  }, []);

  const deleteOrder = useCallback((logId: number) => {
    const target = logsList.find((l) => l.id === logId);
    if (!target) return;
    setLogsList((prev) => prev.filter((l) => l.id !== logId));
    toast.success(`Maintenance record for "${target.assetName}" has been removed.`, { id: `manager-maintenance-del-${logId}` });
  }, [logsList]);

  return { logsList, createOrder, updateOrderStatus, deleteOrder };
}

export function useManagerMaintenanceAssetOptions(isOpen: boolean) {
  const [liveAssets, setLiveAssets] = useState<Array<{ name: string; category: string; location: string; status: string }>>([]);

  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen]);

  return liveAssets;
}
