'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import {
  executeSystemHealthAction,
  fetchSystemHealthOverview,
  runSystemHealthDiagnostics,
  type SystemHealthActionType,
} from '@/app/frontend_superadmin/superadmin_system/system_health_overview/api/superadmin_system_health_overview.api';

function unwrapHealthPayload(res: unknown): Record<string, unknown> | null {
  if (!res || typeof res !== 'object' || Array.isArray(res)) return null;
  const obj = res as Record<string, unknown>;
  if (obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data) && !('telemetry' in obj)) {
    return obj.data as Record<string, unknown>;
  }
  return obj;
}

export function useSuperadminSystemHealthOverview() {
  const [autoRefreshInterval, setAutoRefreshInterval] = useState<number>(15);
  const [lastUpdated, setLastUpdated] = useState<Date>(() => new Date());
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [remoteHealth, setRemoteHealth] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    let active = true;
    setError(null);
    void fetchSystemHealthOverview()
      .then((res) => {
        if (!active || !res || typeof res !== 'object' || Array.isArray(res)) return;
        if ('success' in res && !res.success) {
          const message = res.message || 'Failed to load system health overview';
          setError(message);
          toast.error(message, { id: 'superadmin:system_health:load-error' });
          return;
        }
        setRemoteHealth(unwrapHealthPayload(res));
      })
      .catch((err) => {
        logger.error('SystemHealthOverviewFetchError', err);
        if (!active) return;
        const message = err instanceof Error ? err.message : 'Failed to load system health overview';
        setError(message);
        toast.error(message, { id: 'superadmin:system_health:load-error' });
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setIsRefreshing(false);
        }
      });
    return () => { active = false; };
  }, [refreshTrigger]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    setLastUpdated(new Date());
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (autoRefreshInterval <= 0) return;
    const interval = setInterval(() => {
      setLastUpdated(new Date());
      setRefreshTrigger((prev) => prev + 1);
    }, autoRefreshInterval * 1000);
    return () => clearInterval(interval);
  }, [autoRefreshInterval]);

  const runDiagnostics = useCallback(async () => {
    const res = await runSystemHealthDiagnostics(createIdempotencyKey());
    if (!res.success || !res.data) {
      throw new Error(res.message || 'Failed to run diagnostics');
    }
    return res.data;
  }, []);

  const executeAction = useCallback(
    async (payload: { actionType: SystemHealthActionType; targetId: string; enabled?: boolean }) => {
      const res = await executeSystemHealthAction(payload, createIdempotencyKey());
      if (!res.success) {
        const msg = res.message || 'Operational action failed';
        toast.error(msg, { id: `superadmin:system_health:action-error:${payload.actionType}` });
        throw new Error(msg);
      }
      if (res.data?.health) {
        setRemoteHealth(res.data.health);
        setLastUpdated(new Date());
      } else {
        handleRefresh();
      }
      return res.data;
    },
    [handleRefresh],
  );

  return {
    autoRefreshInterval,
    setAutoRefreshInterval,
    lastUpdated,
    refreshTrigger,
    isRefreshing,
    loading,
    error,
    remoteHealth,
    handleRefresh,
    runDiagnostics,
    executeAction,
  };
}
