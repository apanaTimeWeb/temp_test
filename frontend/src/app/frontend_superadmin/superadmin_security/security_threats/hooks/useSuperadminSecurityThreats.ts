// RESPONSIBILITY: Live PostgreSQL-backed state, server pagination/filtering, incident reporting, mitigation, and CSV export for security threats.
// FLOW: PageClient -> useSuperadminSecurityThreats -> superadmin_security_threats.api -> backend controller -> PostgreSQL

'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  createSecurityThreatRule,
  fetchSecurityThreats,
  mitigateSecurityThreat,
} from '@/app/frontend_superadmin/superadmin_security/security_threats/api/superadmin_security_threats.api';
import { useSuperadminSecurityThreatsConfirm } from '@/app/frontend_superadmin/superadmin_security/security_threats/hooks/useSuperadminSecurityThreatsConfirm';
import {
  SecurityThreatCreateSchema,
  type SecurityThreatCreateDto,
  type SecurityThreatSeverityDto,
  type SecurityThreatStatusDto,
  type SecurityThreatsCountsDto,
} from '@/app/frontend_superadmin/superadmin_security/security_threats/schemas/SuperadminSecurityThreatsSchema';
import type { SuperadminSecurityFailedLogin } from '@/app/frontend_superadmin/superadmin_security/security_threats/types/SuperadminSecurityThreatsOperationsPanelsComponentTypes';

function sanitizeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export interface ThreatsBannerMessage {
  readonly type: 'success' | 'error';
  readonly text: string;
}

export function useSuperadminSecurityThreats() {
  const confirm = useSuperadminSecurityThreatsConfirm();
  const [securityRows, setSecurityRows] = useState<SuperadminSecurityFailedLogin[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [banner, setBanner] = useState<ThreatsBannerMessage | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [mitigatingId, setMitigatingId] = useState<string | null>(null);

  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(25);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [searchQuery, setSearchQueryState] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [severityFilter, setSeverityFilterState] = useState<'ALL' | SecurityThreatSeverityDto>('ALL');
  const [statusFilter, setStatusFilterState] = useState<'ALL' | SecurityThreatStatusDto>('ALL');
  const [counts, setCounts] = useState<SecurityThreatsCountsDto>({
    total: 0,
    openCount: 0,
    mitigatedCount: 0,
    criticalCount: 0,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const loadThreats = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const result = await fetchSecurityThreats({
        page,
        limit,
        severity: severityFilter,
        status: statusFilter,
        search: debouncedSearch,
      });

      const mapped: SuperadminSecurityFailedLogin[] = result.items.map((item) => ({
        id: item.id,
        ip: item.sourceIp,
        user: item.targetEmail?.trim() || item.severity,
        time: item.detectedAt,
        reason: item.reason?.trim() || item.description,
        severity: item.severity,
        status: item.status,
        description: item.description,
      }));

      setSecurityRows(mapped);
      setTotal(result.total);
      setTotalPages(result.totalPages);
      setCounts(result.counts);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load security threat records.');
    } finally {
      setLoading(false);
    }
  }, [page, limit, severityFilter, statusFilter, debouncedSearch]);

  useEffect(() => {
    void loadThreats();
  }, [loadThreats]);

  const handleSearchChange = useCallback((value: string) => {
    setSearchQueryState(value);
    setPage(1);
  }, []);

  const handleSeverityFilterChange = useCallback((value: 'ALL' | SecurityThreatSeverityDto) => {
    setSeverityFilterState(value);
    setPage(1);
  }, []);

  const handleStatusFilterChange = useCallback((value: 'ALL' | SecurityThreatStatusDto) => {
    setStatusFilterState(value);
    setPage(1);
  }, []);

  const handlePageSizeChange = useCallback((nextLimit: number) => {
    setLimit(nextLimit);
    setPage(1);
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearchQueryState('');
    setDebouncedSearch('');
    setSeverityFilterState('ALL');
    setStatusFilterState('ALL');
    setPage(1);
  }, []);

  const handleReportThreat = useCallback(
    async (payload: SecurityThreatCreateDto): Promise<boolean> => {
      const parsed = SecurityThreatCreateSchema.safeParse(payload);
      if (!parsed.success) {
        setBanner({
          type: 'error',
          text: parsed.error.issues[0]?.message ?? 'Provide valid threat incident details.',
        });
        return false;
      }

      setIsSubmitting(true);
      setBanner(null);
      try {
        const created = await createSecurityThreatRule(parsed.data);
        setBanner({
          type: 'success',
          text: `Security threat from ${created.sourceIp} (${created.severity}) recorded to database.`,
        });
        await loadThreats();
        return true;
      } catch (error) {
        setBanner({
          type: 'error',
          text: error instanceof Error ? error.message : 'Failed to record security threat incident.',
        });
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [loadThreats],
  );

  const handleMitigateThreat = useCallback(
    async (id: string, sourceIp: string): Promise<void> => {
      const confirmed = await confirm(
        `Mark threat incident from ${sourceIp} as mitigated? This records a permanent audit entry.`,
        {
          title: 'Mitigate security threat',
          confirmLabel: 'Mark Mitigated',
          cancelLabel: 'Cancel',
          destructive: false,
        },
      );
      if (!confirmed) return;

      setMitigatingId(id);
      setBanner(null);
      try {
        await mitigateSecurityThreat(id);
        setBanner({
          type: 'success',
          text: `Threat incident from ${sourceIp} marked as MITIGATED.`,
        });
        await loadThreats();
      } catch (error) {
        setBanner({
          type: 'error',
          text: error instanceof Error ? error.message : 'Failed to mitigate security threat.',
        });
      } finally {
        setMitigatingId(null);
      }
    },
    [confirm, loadThreats],
  );

  const handleExportLogs = useCallback(() => {
    if (typeof document === 'undefined' || securityRows.length === 0) return;
    const headers = ['ID', 'Severity', 'Status', 'Source IP', 'Target', 'Summary', 'Detected At'];
    const rows = securityRows.map((row) =>
      [
        row.id,
        row.severity,
        row.status,
        row.ip,
        row.user,
        row.reason,
        row.time,
      ]
        .map(sanitizeCsvCell)
        .join(','),
    );
    const csvContent = [headers.map(sanitizeCsvCell).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `superadmin_security_threats_page_${page}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }, [page, securityRows]);

  return {
    securityRows,
    loading,
    errorMessage,
    banner,
    dismissBanner: () => setBanner(null),
    isSubmitting,
    mitigatingId,
    page,
    limit,
    total,
    totalPages,
    counts,
    searchQuery,
    severityFilter,
    statusFilter,
    setPage,
    handleSearchChange,
    handleSeverityFilterChange,
    handleStatusFilterChange,
    handlePageSizeChange,
    handleResetFilters,
    handleReportThreat,
    handleMitigateThreat,
    handleExportLogs,
    refetch: loadThreats,
  };
}
