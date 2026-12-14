'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { fetchSystemAuditLogs } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/api/superadmin_audit_logs_overview.api';
import { mapBackendAuditLogToUi } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/utils/SuperadminAuditLogsOverviewMappers';
import type { Log } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/types/SuperadminAuditLogsOverviewPageClientComponentTypes';

export function useSuperadminSystemAuditLogs() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadLogs = useCallback(async (signal?: { active: boolean }, showToastOnSuccess = false) => {
    if (showToastOnSuccess) {
      setIsRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const res = await fetchSystemAuditLogs();
      if (signal && !signal.active) return;
      if (res && typeof res === 'object' && 'success' in res && !res.success) {
        const message = res.message || (showToastOnSuccess ? 'Failed to refresh audit logs' : 'Failed to load system audit logs');
        setError(message);
        toast.error(message, {
          id: showToastOnSuccess ? 'superadmin:audit:refresh-error' : 'superadmin:audit:load-error',
        });
        return;
      }
      const items = extractSuperadminArray(res);
      setLogs(items ? items.map((item) => mapBackendAuditLogToUi((item ?? {}) as Record<string, unknown>)) : []);
      if (showToastOnSuccess) {
        toast.success('System audit log stream re-synchronized', {
          id: 'superadmin:audit:refresh',
        });
      }
    } catch (err) {
      if (signal && !signal.active) return;
      const message = err instanceof Error ? err.message : (showToastOnSuccess ? 'Failed to refresh audit logs' : 'Failed to load system audit logs');
      setError(message);
      toast.error(message, {
        id: showToastOnSuccess ? 'superadmin:audit:refresh-error' : 'superadmin:audit:load-error',
      });
    } finally {
      if (!signal || signal.active) {
        setLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    const signal = { active: true };
    void loadLogs(signal, false);
    return () => { signal.active = false; };
  }, [loadLogs]);

  return {
    logs,
    loading,
    error,
    isRefreshing,
    reload: () => void loadLogs(undefined, false),
    refresh: () => void loadLogs(undefined, true),
  };
}
