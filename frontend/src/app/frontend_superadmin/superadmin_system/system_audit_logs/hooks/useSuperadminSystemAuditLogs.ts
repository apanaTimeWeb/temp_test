// RESPONSIBILITY: TanStack Query server-state hook for system_audit_logs (paginated query, debounced filters, explicit refresh).
// FLOW: SuperadminAuditLogsOverviewPageClient -> useSuperadminSystemAuditLogs -> superadmin_audit_logs_overview.api.ts

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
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
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

export function useSuperadminSystemAuditLogs(filters?: UseSuperadminSystemAuditLogsFilters) {
  const t = useTranslations('SUPERADMIN_AUDIT_LOGS');
  const action = filters?.action ?? 'All Actions';
  const actorId = filters?.actorId?.trim() || undefined;
  const libraryId = filters?.libraryId?.trim() || undefined;
  const rawSearch = filters?.search ?? '';
  const dateFrom = filters?.dateFrom?.trim() || undefined;
  const dateTo = filters?.dateTo?.trim() || undefined;
  const page = filters?.page ?? 1;
  const limit = filters?.limit ?? 10;

  const [debouncedSearch, setDebouncedSearch] = useState(rawSearch);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(rawSearch.trim()), 300);
    return () => clearTimeout(timer);
  }, [rawSearch]);

  const cacheScope = useMemo(() => readSystemAuditLogsCacheScope(), []);
  const queryFilters = useMemo(
    () => ({ action, actorId, libraryId, search: debouncedSearch, dateFrom, dateTo, page, limit }),
    [action, actorId, libraryId, debouncedSearch, dateFrom, dateTo, page, limit],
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
      toast.error(t('COPY.AUDIT_LOGS_REFRESH_ERROR'), { id: 'superadmin:audit:refresh-error' });
      return;
    }
    toast.success(t('COPY.AUDIT_LOGS_REFRESH_SUCCESS'), {
      id: 'superadmin:audit:refresh',
    });
  }, [logsQuery, t]);

  const error = logsQuery.error ? 'AUDIT_LOGS_LOAD_ERROR' : null;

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
