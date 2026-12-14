'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { extractSuperadminObject } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { fetchSecurityOverview } from '@/app/frontend_superadmin/superadmin_security/security_overview/api/superadmin_security_overview.api';
import type { ThreatEvent } from '@/app/frontend_superadmin/superadmin_security/security_overview/components/SuperadminSecurityOverviewThreatEventsTable';

export interface SecurityOverviewPayload {
  failedLoginsCount?: number;
  activeSessionsCount?: number;
  blockedIpsCount?: number;
  threatEvents?: ThreatEvent[];
}

/**
 * Owns live security overview loading, threat event filtering/pagination state,
 * threat scan execution, and CSV audit export.
 */
export function useSuperadminSecurityOverview() {
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [threatSearch, setThreatSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('All');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(5);
  const [remoteOverview, setRemoteOverview] = useState<SecurityOverviewPayload | null>(null);
  const threatScanTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMessage(null);
    void fetchSecurityOverview()
      .then((res) => {
        if (res && typeof res === 'object' && 'success' in res && !res.success) {
          throw new Error(res.message || 'Failed to load security overview');
        }
        const payloadObj = extractSuperadminObject(res);
        if (active && payloadObj) {
          setRemoteOverview(payloadObj as SecurityOverviewPayload);
        }
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : 'Failed to load security overview';
        if (active) setErrorMessage(msg);
        toast.error(msg, { id: 'superadmin:security_overview:load-error' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === 'sensitive-actions') {
      const el = document.getElementById('threat-events-section');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  useEffect(() => {
    return () => {
      if (threatScanTimerRef.current !== null) {
        window.clearTimeout(threatScanTimerRef.current);
      }
    };
  }, []);

  const threatEvents: ThreatEvent[] = remoteOverview?.threatEvents ?? [];

  const handleRunThreatScan = useCallback(async () => {
    setIsScanning(true);
    toast.message('Initiating security threat scan across all clusters...', { id: 'threat-scan' });
    try {
      const res = await fetchSecurityOverview();
      if (res && typeof res === 'object' && 'success' in res && !res.success) {
        throw new Error(res.message || 'Security threat scan failed');
      }
      const payloadObj = extractSuperadminObject(res) as (SecurityOverviewPayload & { activeThreatsCount?: number }) | null;
      if (payloadObj) {
        setRemoteOverview(payloadObj);
      }
      const count = payloadObj?.activeThreatsCount ?? payloadObj?.threatEvents?.length ?? 0;
      toast.success(`Security scan completed: ${count} active threat(s) detected`, {
        id: 'superadmin:security_overview:threat-scan-complete',
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Security threat scan failed', {
        id: 'superadmin:security_overview:threat-scan-error',
      });
    } finally {
      setIsScanning(false);
    }
  }, []);

  const handleExportSecurityAudit = useCallback(() => {
    const esc = (v: unknown) => {
      const s = String(v ?? '');
      return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
    };
    const csvContent =
      'EventID,Timestamp,Event,Severity,OriginIP,Target,Status\n' +
      threatEvents
        .map((e) => [e.id, e.timestamp, e.event, e.severity, e.originIp, e.targetUser, e.status].map(esc).join(','))
        .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `security_threat_audit_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Security audit log downloaded', {
      id: 'superadmin:security_overview:audit-export-success',
    });
  }, [threatEvents]);

  return {
    loading,
    errorMessage,
    remoteOverview,
    threatEvents,
    isScanning,
    threatSearch,
    setThreatSearch,
    severityFilter,
    setSeverityFilter,
    page,
    setPage,
    pageSize,
    setPageSize,
    handleRunThreatScan,
    handleExportSecurityAudit,
  };
}
