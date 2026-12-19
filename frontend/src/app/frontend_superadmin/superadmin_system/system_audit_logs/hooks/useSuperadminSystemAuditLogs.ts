// RESPONSIBILITY: TanStack Query server-state hook for system_audit_logs (paginated query, debounced filters, explicit refresh).
// FLOW: SuperadminAuditLogsOverviewPageClient -> useSuperadminSystemAuditLogs -> superadmin_audit_logs_overview.api.ts

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { fetchSystemAuditLogs } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/api/superadmin_audit_logs_overview.api';
import { SUPERADMIN_AUDIT_LOGS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/api/superadmin_audit_logs.query_keys';
import { readSystemAuditLogsCacheScope } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/utils/SuperadminSystemAuditLogsScope';
import { mapBackendAuditLogToUi } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/utils/SuperadminAuditLogsOverviewMappers';
import type { Log } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/types/SuperadminAuditLogsOverviewPageClientComponentTypes';
import type { SystemAuditLogsSummaryContract } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/schemas/SuperadminAuditLogsSchema';

export interface UseSuperadminSystemAuditLogsFilters {
  action?: string;
  actorId?: string;
  libraryId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export function useSuperadminSystemAuditLogs(filters?: UseSuperadminSystemAuditLogsFilters) {
  const action = filters?.action ?? 'All Actions';
  const actorId = filters?.actorId?.trim() || undefined;
  const libraryId = filters?.libraryId?.trim() || undefined;
  const rawSearch = filters?.search ?? '';
  const page = filters?.page ?? 1;
  const limit = filters?.limit ?? 10;

  const [debouncedSearch, setDebouncedSearch] = useState(rawSearch);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(rawSearch.trim()), 300);
    return () => clearTimeout(timer);
  }, [rawSearch]);

  const cacheScope = useMemo(() => readSystemAuditLogsCacheScope(), []);
  const queryFilters = useMemo(
    () => ({ action, actorId, libraryId, search: debouncedSearch, page, limit }),
    [action, actorId, libraryId, debouncedSearch, page, limit],
  );

  const logsQuery = useQuery({
    queryKey: SUPERADMIN_AUDIT_LOGS_QUERY_KEYS.scopedList(cacheScope, queryFilters),
    queryFn: () => fetchSystemAuditLogs(queryFilters),
    placeholderData: keepPreviousData,
  });

  const logs: Log[] = useMemo(
    () => (logsQuery.data?.items ?? []).map((item) => mapBackendAuditLogToUi(item)),
    [logsQuery.data],
  );

  const total = logsQuery.data?.total ?? logs.length;

  const summary: SystemAuditLogsSummaryContract = useMemo(() => {
    if (logsQuery.data?.summary) {
      return logsQuery.data.summary;
    }
    return {
      total,
      createdCount: logs.filter((l) => l.action === 'Created').length,
      deletedCount: logs.filter((l) => l.action === 'Deleted').length,
      uniqueActors: new Set(logs.map((l) => l.user)).size,
    };
  }, [logsQuery.data?.summary, total, logs]);

  const reload = useCallback(() => {
    void logsQuery.refetch();
  }, [logsQuery]);

  const refresh = useCallback(async () => {
    const result = await logsQuery.refetch();
    if (result.error) {
      const message =
        result.error instanceof Error ? result.error.message : 'Failed to refresh audit logs';
      toast.error(message, { id: 'superadmin:audit:refresh-error' });
      return;
    }
    toast.success('System audit log stream re-synchronized', {
      id: 'superadmin:audit:refresh',
    });
  }, [logsQuery]);

  const error =
    logsQuery.error instanceof Error
      ? logsQuery.error.message
      : logsQuery.error
        ? 'Failed to load system audit logs'
        : null;

  return {
    logs,
    total,
    summary,
    loading: logsQuery.isLoading,
    isRefreshing: logsQuery.isFetching && !logsQuery.isLoading,
    error,
    reload,
    refresh: () => void refresh(),
  };
}
