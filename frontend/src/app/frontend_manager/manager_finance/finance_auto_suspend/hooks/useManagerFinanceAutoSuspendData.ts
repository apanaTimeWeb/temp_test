'use client';

import {
  fetchManagerAutoSuspendList,
  reinstateManagerAutoSuspendStudent,
} from '@/app/frontend_manager/manager_finance/finance_auto_suspend/api/manager_finance_auto_suspend.api';
import {
  MANAGER_FINANCE_SAMPLE_AUTO_SUSPEND_CONFIG,
  MANAGER_FINANCE_SAMPLE_SUSPENDED_STUDENTS,
} from '@/app/frontend_manager/manager_finance/finance_auto_suspend/hooks/ManagerFinanceAutoSuspendDemoRepository';
import type {
  ManagerFinanceAutoSuspendConfig as Config,
  ManagerFinanceAutoSuspendSuspendedStudent as SuspendedStudent,
} from '@/app/frontend_manager/manager_finance/finance_auto_suspend/types/ManagerFinanceAutoSuspendTypes';
import { createIdempotencyKey } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

const EMPTY_CONFIG: Config = {
  daysBeforeSuspend: 0,
  currentlySuspended: 0,
  autoRestoredThisMonth: 0,
  manualRestores: 0,
};

function parseAutoSuspendPayload(data: unknown): { rows: SuspendedStudent[]; configPatch?: Partial<Config> } {
  if (Array.isArray(data)) {
    return { rows: data as SuspendedStudent[] };
  }
  if (data && typeof data === 'object') {
    const obj = data as { items?: unknown; config?: Partial<Config> };
    const rows = Array.isArray(obj.items) ? (obj.items as SuspendedStudent[]) : [];
    return { rows, configPatch: obj.config };
  }
  return { rows: [] };
}

/** Manages live auto-suspend policy metrics, suspended students list, and reinstatement mutations. */
export function useManagerFinanceAutoSuspendData() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [config, setConfig] = useState<Config>(() =>
    isDemoMode ? { ...MANAGER_FINANCE_SAMPLE_AUTO_SUSPEND_CONFIG } : EMPTY_CONFIG
  );
  const [suspended, setSuspended] = useState<SuspendedStudent[]>(() =>
    isDemoMode ? [...MANAGER_FINANCE_SAMPLE_SUSPENDED_STUDENTS] : []
  );

  const loadList = useCallback(async (isActive?: () => boolean) => {
    try {
      const res = await fetchManagerAutoSuspendList();
      if (isActive && !isActive()) return;
      if (!res.success) {
        toast.error(res.message || 'Failed to load auto-suspend records', { id: 'autosuspend-load-error' });
        return;
      }
      const { rows, configPatch } = parseAutoSuspendPayload(res.data);
      setSuspended(rows);
      setConfig((prev) => ({
        ...prev,
        ...configPatch,
        currentlySuspended: configPatch?.currentlySuspended ?? rows.length,
      }));
    } catch (err) {
      if (isActive && !isActive()) return;
      setSuspended([]);
      toast.error(err instanceof Error ? err.message : 'Failed to load auto-suspend records', {
        id: 'autosuspend-load-error',
      });
    }
  }, []);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void loadList(() => active);
    return () => {
      active = false;
    };
  }, [isDemoMode, loadList]);

  const restoreStudent = useCallback(
    async (student: SuspendedStudent) => {
      if (!isDemoMode) {
        try {
          const res = await reinstateManagerAutoSuspendStudent(String(student.id), createIdempotencyKey());
          if (!res.success) {
            toast.error(res.message || 'Failed to reinstate student', { id: 'autosuspend-restore-error' });
            return false;
          }
        } catch (err) {
          toast.error(err instanceof Error ? err.message : 'Failed to reinstate student', {
            id: 'autosuspend-restore-error',
          });
          return false;
        }
      }
      setSuspended((prev) => prev.filter((item) => item.id !== student.id));
      setConfig((prev) => ({
        ...prev,
        currentlySuspended: Math.max(0, prev.currentlySuspended - 1),
        manualRestores: prev.manualRestores + 1,
      }));
      toast.success(`Student ${student.studentName} (${student.smartId}) restored and dues cleared!`, {
        id: 'autosuspend-restore-success',
      });
      if (!isDemoMode) {
        void loadList();
      }
      return true;
    },
    [isDemoMode, loadList]
  );

  return {
    config,
    suspended,
    restoreStudent,
  };
}
