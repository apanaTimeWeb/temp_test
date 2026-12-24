'use client';

// RESPONSIBILITY: TanStack Query server-state hook for security_overview posture, 300ms debounced threat filtering, threat scan, and CSV export.
// FLOW: SuperadminSecurityOverviewPageClient -> useSuperadminSecurityOverview -> superadmin_security_overview.api.ts

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { fetchSecurityOverview } from '@/app/frontend_superadmin/superadmin_security/security_overview/api/superadmin_security_overview.api';
import { SUPERADMIN_SECURITY_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_security/security_overview/api/superadmin_security_overview.query_keys';
import { SecurityOverviewPostureSchema } from '@/app/frontend_superadmin/superadmin_security/security_overview/schemas/SuperadminSecurityOverviewPolicySchema';
import { extractSecurityOverviewObject } from '@/app/frontend_superadmin/superadmin_security/security_overview/utils/SuperadminSecurityOverviewEnvelope';
import { buildThreatEventsCsv } from '@/app/frontend_superadmin/superadmin_security/security_overview/utils/SuperadminSecurityOverviewExport';
import { readSecurityOverviewCacheScope } from '@/app/frontend_superadmin/superadmin_security/security_overview/utils/SuperadminSecurityOverviewScope';
import type { ThreatEvent } from '@/app/frontend_superadmin/superadmin_security/security_overview/components/SuperadminSecurityOverviewThreatEventsTable';

export interface SecurityOverviewPayload {
  securityScore?: number;
  failedLoginsCount?: number;
  activeSessionsCount?: number;
  blockedIpsCount?: number;
  activeThreatsCount?: number;
  threatEvents?: ThreatEvent[];
}

async function fetchValidatedPosture(): Promise<SecurityOverviewPayload> {
  const res = await fetchSecurityOverview();
  if (res && typeof res === 'object' && 'success' in res && !res.success) {
    throw new Error('SECURITY_OVERVIEW_LOAD_ERROR');
  }
  const parsed = SecurityOverviewPostureSchema.safeParse(extractSecurityOverviewObject(res));
  if (!parsed.success) {
    throw new Error('Invalid security overview response payload');
  }
  return parsed.data;
}

export function useSuperadminSecurityOverview() {
  const queryClient = useQueryClient();
  const cacheScope = useMemo(() => readSecurityOverviewCacheScope(), []);
  const postureKey = useMemo(
    () => SUPERADMIN_SECURITY_OVERVIEW_QUERY_KEYS.scopedPosture(cacheScope),
    [cacheScope],
  );

  const [isScanning, setIsScanning] = useState(false);
  const [threatSearch, setThreatSearch] = useState('');
  const [debouncedThreatSearch, setDebouncedThreatSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('All');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(5);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedThreatSearch(threatSearch.trim()), 300);
    return () => clearTimeout(timer);
  }, [threatSearch]);

  const overviewQuery = useQuery({
    queryKey: postureKey,
    queryFn: fetchValidatedPosture,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === 'sensitive-actions') {
      document.getElementById('threat-events-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const refetch = useCallback(() => {
    void overviewQuery.refetch();
  }, [overviewQuery]);

  const remoteOverview = overviewQuery.data ?? null;
  const threatEvents: ThreatEvent[] = useMemo(() => remoteOverview?.threatEvents ?? [], [remoteOverview?.threatEvents]);

  const handleRunThreatScan = useCallback(async () => {
    setIsScanning(true);
    toast.message('Initiating security threat scan across all clusters...', { id: 'threat-scan' });
    try {
      const data = await fetchValidatedPosture();
      queryClient.setQueryData(postureKey, data);
      const count = data.activeThreatsCount ?? data.threatEvents?.length ?? 0;
      toast.success(`Security scan completed: ${count} active threat(s) detected`, {
        id: 'superadmin:security_overview:threat-scan-complete',
      });
    } catch (err) {
      toast.error('Security threat scan failed', {
        id: 'superadmin:security_overview:threat-scan-error',
      });
    } finally {
      setIsScanning(false);
    }
  }, [postureKey, queryClient]);

  const revokeTimerRef = useRef<number | null>(null);
  useEffect(() => () => {
    if (revokeTimerRef.current !== null) window.clearTimeout(revokeTimerRef.current);
  }, []);

  const handleExportSecurityAudit = useCallback(() => {
    if (threatEvents.length === 0) {
      toast.info('No security threat events available to export.', {
        id: 'superadmin:security_overview:audit-export-empty',
      });
      return;
    }
    const blob = new Blob([buildThreatEventsCsv(threatEvents)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `security_threat_audit_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    if (revokeTimerRef.current !== null) window.clearTimeout(revokeTimerRef.current);
    revokeTimerRef.current = window.setTimeout(() => { revokeTimerRef.current = null; URL.revokeObjectURL(url); }, 1000);
    toast.success('Security audit log downloaded', {
      id: 'superadmin:security_overview:audit-export-success',
    });
  }, [threatEvents]);

  const errorMessage = overviewQuery.error ? 'SECURITY_OVERVIEW_LOAD_ERROR' : null;

  return {
    loading: overviewQuery.isLoading,
    isRefreshing: overviewQuery.isFetching && !overviewQuery.isLoading,
    errorMessage,
    remoteOverview,
    threatEvents,
    isScanning,
    threatSearch,
    debouncedThreatSearch,
    setThreatSearch,
    severityFilter,
    setSeverityFilter,
    page,
    setPage,
    pageSize,
    setPageSize,
    handleRunThreatScan,
    handleExportSecurityAudit,
    refetch,
  };
}
