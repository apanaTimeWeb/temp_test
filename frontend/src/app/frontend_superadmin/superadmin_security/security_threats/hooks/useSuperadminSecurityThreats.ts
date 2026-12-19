// RESPONSIBILITY: Live PostgreSQL-backed state, TanStack Query caching, server pagination/filtering, reporting, mitigation, and CSV export for security threats.
// FLOW: PageClient -> useSuperadminSecurityThreats -> superadmin_security_threats.api -> backend controller -> PostgreSQL

'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { createIdempotencyKey } from '@/lib/api';
import {
  createSecurityThreatRule,
  fetchSecurityThreats,
  mitigateSecurityThreat,
} from '@/app/frontend_superadmin/superadmin_security/security_threats/api/superadmin_security_threats.api';
import { SUPERADMIN_SECURITY_THREATS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_security/security_threats/api/superadmin_security_threats.query_keys';
import { useSuperadminSecurityThreatsConfirm } from '@/app/frontend_superadmin/superadmin_security/security_threats/hooks/useSuperadminSecurityThreatsConfirm';
import {
  SecurityThreatCreateSchema,
  type SecurityThreatCreateDto,
  type SecurityThreatSeverityDto,
  type SecurityThreatStatusDto,
  type SecurityThreatsCountsDto,
} from '@/app/frontend_superadmin/superadmin_security/security_threats/schemas/SuperadminSecurityThreatsSchema';
import type { SuperadminSecurityFailedLogin } from '@/app/frontend_superadmin/superadmin_security/security_threats/types/SuperadminSecurityThreatsOperationsPanelsComponentTypes';
import { downloadSecurityThreatsCsv } from '@/app/frontend_superadmin/superadmin_security/security_threats/utils/SuperadminSecurityThreatsCsv';
import { readSecurityThreatsCacheScope } from '@/app/frontend_superadmin/superadmin_security/security_threats/utils/SuperadminSecurityThreatsScope';

export interface ThreatsBannerMessage {
  readonly type: 'success' | 'error';
  readonly text: string;
}

const EMPTY_COUNTS: SecurityThreatsCountsDto = { total: 0, openCount: 0, mitigatedCount: 0, criticalCount: 0 };

export function useSuperadminSecurityThreats() {
  const confirm = useSuperadminSecurityThreatsConfirm();
  const queryClient = useQueryClient();
  const cacheScope = useMemo(() => readSecurityThreatsCacheScope(), []);
  const createIntentRef = useRef<{ sig: string; key: string } | null>(null);
  const mitigateKeysRef = useRef<Map<string, string>>(new Map());
  const [banner, setBanner] = useState<ThreatsBannerMessage | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mitigatingId, setMitigatingId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [searchQuery, setSearchQueryState] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [severityFilter, setSeverityFilterState] = useState<'ALL' | SecurityThreatSeverityDto>('ALL');
  const [statusFilter, setStatusFilterState] = useState<'ALL' | SecurityThreatStatusDto>('ALL');

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const filters = { page, limit, severity: severityFilter, status: statusFilter, search: debouncedSearch };
  const threatsQuery = useQuery({
    queryKey: SUPERADMIN_SECURITY_THREATS_QUERY_KEYS.scopedList(cacheScope, filters),
    queryFn: () => fetchSecurityThreats(filters),
    placeholderData: keepPreviousData,
  });

  const securityRows: SuperadminSecurityFailedLogin[] = useMemo(
    () => (threatsQuery.data?.items ?? []).map((item) => ({
      id: item.id, ip: item.sourceIp, user: item.targetEmail?.trim() || item.severity,
      time: item.detectedAt, reason: item.reason?.trim() || item.description,
      severity: item.severity, status: item.status, description: item.description,
    })),
    [threatsQuery.data?.items],
  );

  const errorMessage = threatsQuery.error instanceof Error
    ? threatsQuery.error.message
    : threatsQuery.isError ? 'Unable to load security threat records.' : null;

  const invalidateLists = useCallback(
    () => queryClient.invalidateQueries({ queryKey: SUPERADMIN_SECURITY_THREATS_QUERY_KEYS.scopedLists(cacheScope) }),
    [cacheScope, queryClient],
  );

  const handleReportThreat = useCallback(async (payload: SecurityThreatCreateDto): Promise<boolean> => {
    const parsed = SecurityThreatCreateSchema.safeParse(payload);
    if (!parsed.success) {
      setBanner({ type: 'error', text: parsed.error.issues[0]?.message ?? 'Provide valid threat incident details.' });
      return false;
    }
    const sig = JSON.stringify(parsed.data);
    if (createIntentRef.current?.sig !== sig) createIntentRef.current = { sig, key: createIdempotencyKey() };
    setIsSubmitting(true);
    setBanner(null);
    try {
      const created = await createSecurityThreatRule(parsed.data, createIntentRef.current.key);
      createIntentRef.current = null;
      setBanner({ type: 'success', text: `Security threat from ${created.sourceIp} (${created.severity}) recorded to database.` });
      await invalidateLists();
      return true;
    } catch (error) {
      setBanner({ type: 'error', text: error instanceof Error ? error.message : 'Failed to record security threat incident.' });
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, [invalidateLists]);

  const handleMitigateThreat = useCallback(async (id: string, sourceIp: string): Promise<void> => {
    const confirmed = await confirm(
      `Mark threat incident from ${sourceIp} as mitigated? This records a permanent audit entry.`,
      { title: 'Mitigate security threat', confirmLabel: 'Mark Mitigated', cancelLabel: 'Cancel', destructive: false },
    );
    if (!confirmed) return;
    let key = mitigateKeysRef.current.get(id);
    if (!key) { key = createIdempotencyKey(); mitigateKeysRef.current.set(id, key); }
    setMitigatingId(id);
    setBanner(null);
    try {
      await mitigateSecurityThreat(id, key);
      mitigateKeysRef.current.delete(id);
      setBanner({ type: 'success', text: `Threat incident from ${sourceIp} marked as MITIGATED.` });
      await invalidateLists();
    } catch (error) {
      setBanner({ type: 'error', text: error instanceof Error ? error.message : 'Failed to mitigate security threat.' });
    } finally {
      setMitigatingId(null);
    }
  }, [confirm, invalidateLists]);

  const handleResetFilters = useCallback(() => {
    setSearchQueryState(''); setDebouncedSearch(''); setSeverityFilterState('ALL'); setStatusFilterState('ALL'); setPage(1);
  }, []);

  return {
    securityRows, loading: threatsQuery.isPending, errorMessage, banner, dismissBanner: () => setBanner(null),
    isSubmitting, mitigatingId, page, limit, total: threatsQuery.data?.total ?? 0,
    totalPages: threatsQuery.data?.totalPages ?? 1, counts: threatsQuery.data?.counts ?? EMPTY_COUNTS,
    searchQuery, severityFilter, statusFilter, setPage,
    handleSearchChange: useCallback((v: string) => { setSearchQueryState(v); setPage(1); }, []),
    handleSeverityFilterChange: useCallback((v: 'ALL' | SecurityThreatSeverityDto) => { setSeverityFilterState(v); setPage(1); }, []),
    handleStatusFilterChange: useCallback((v: 'ALL' | SecurityThreatStatusDto) => { setStatusFilterState(v); setPage(1); }, []),
    handlePageSizeChange: useCallback((n: number) => { setLimit(n); setPage(1); }, []),
    handleResetFilters, handleReportThreat, handleMitigateThreat,
    handleExportLogs: useCallback(() => downloadSecurityThreatsCsv(securityRows, page), [page, securityRows]),
    refetch: useCallback(async () => { await threatsQuery.refetch(); }, [threatsQuery]),
  };
}
