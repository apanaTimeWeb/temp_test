// RESPONSIBILITY: TanStack Query server-state hook for system_health_overview (polling, manual refresh, diagnostics, audited actions).
// FLOW: SuperadminSystemHealthOverviewMain -> useSuperadminSystemHealthOverview -> superadmin_system_health_overview.api.ts

'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import {
  executeSystemHealthAction,
  fetchSystemHealthOverview,
  runSystemHealthDiagnostics,
  type SystemHealthActionType,
} from '@/app/frontend_superadmin/superadmin_system/system_health_overview/api/superadmin_system_health_overview.api';
import { SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/api/superadmin_system_health_overview.query_keys';
import { readSystemHealthScope } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/utils/SuperadminSystemHealthOverviewScope';

export function useSuperadminSystemHealthOverview() {
  const queryClient = useQueryClient();
  const scope = useMemo(() => readSystemHealthScope(), []);
  const overviewKey = useMemo(() => SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_QUERY_KEYS.scopedList(scope, { scope: 'overview' }), [scope]);
  const [autoRefreshInterval, setAutoRefreshInterval] = useState<number>(15);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);
  const [lastUpdated, setLastUpdated] = useState<Date>(() => new Date());
  const idempotencyRef = useRef<{ action: string; key: string } | null>(null);

  const getIdempotencyKey = useCallback((action: string) => {
    if (idempotencyRef.current?.action === action) {
      return idempotencyRef.current.key;
    }
    const key = createIdempotencyKey();
    idempotencyRef.current = { action, key };
    return key;
  }, []);

  const clearIdempotencyKey = useCallback((action: string) => {
    if (idempotencyRef.current?.action === action) {
      idempotencyRef.current = null;
    }
  }, []);

  const healthQuery = useQuery({
    queryKey: overviewKey,
    queryFn: async () => {
      const data = await fetchSystemHealthOverview();
      setLastUpdated(new Date());
      return data;
    },
    refetchInterval: autoRefreshInterval > 0 ? autoRefreshInterval * 1000 : false,
  });

  useEffect(() => {
    if (healthQuery.error) {
      logger.error('SystemHealthOverviewFetchError', healthQuery.error);
      const message =
        healthQuery.error instanceof Error
          ? healthQuery.error.message
          : 'Failed to load system health overview';
      toast.error(message, { id: 'superadmin:system_health:load-error' });
    }
  }, [healthQuery.error]);

  const handleRefresh = useCallback(() => {
    setLastUpdated(new Date());
    setRefreshTrigger((prev) => prev + 1);
    void healthQuery.refetch();
  }, [healthQuery]);

  const diagnosticsMutation = useMutation({
    mutationFn: async () => {
      const key = getIdempotencyKey('diagnostics');
      return runSystemHealthDiagnostics(key);
    },
    onSuccess: () => {
      clearIdempotencyKey('diagnostics');
    },
  });

  const actionMutation = useMutation({
    mutationFn: async (payload: {
      actionType: SystemHealthActionType;
      targetId: string;
      enabled?: boolean;
    }) => {
      const actionKey = `${payload.actionType}:${payload.targetId}:${String(payload.enabled ?? '')}`;
      const key = getIdempotencyKey(actionKey);
      const data = await executeSystemHealthAction(payload, key);
      return { data, actionKey };
    },
    onSuccess: async ({ data, actionKey }) => {
      clearIdempotencyKey(actionKey);
      if (data.health) {
        queryClient.setQueryData(overviewKey, data.health);
        setLastUpdated(new Date());
      } else {
        await queryClient.invalidateQueries({
          queryKey: SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_QUERY_KEYS.scopedLists(scope),
        });
      }
    },
    onError: (err, payload) => {
      const msg = err instanceof Error ? err.message : 'Operational action failed';
      toast.error(msg, { id: `superadmin:system_health:action-error:${payload.actionType}` });
    },
  });

  const runDiagnostics = useCallback(async () => {
    return diagnosticsMutation.mutateAsync();
  }, [diagnosticsMutation]);

  const executeAction = useCallback(
    async (payload: { actionType: SystemHealthActionType; targetId: string; enabled?: boolean }) => {
      const result = await actionMutation.mutateAsync(payload);
      return result.data;
    },
    [actionMutation],
  );

  const error =
    healthQuery.error instanceof Error
      ? healthQuery.error.message
      : healthQuery.error
        ? 'Failed to load system health overview'
        : null;

  return {
    autoRefreshInterval,
    setAutoRefreshInterval,
    lastUpdated,
    refreshTrigger,
    isRefreshing: healthQuery.isFetching && !healthQuery.isLoading,
    loading: healthQuery.isLoading,
    error,
    remoteHealth: (healthQuery.data as Record<string, unknown> | undefined) ?? null,
    handleRefresh,
    runDiagnostics,
    executeAction,
  };
}
