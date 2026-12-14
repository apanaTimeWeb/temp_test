'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { fetchSecurityThreats } from '@/app/frontend_superadmin/superadmin_security/security_threats/api/superadmin_security_threats.api';
import { SUPERADMIN_SECURITY_OVERVIEW_PAGE_CLIENT_FIELDS } from '@/app/frontend_superadmin/superadmin_security/security_threats/constants/SuperadminSecurityThreatsStaticConstants';
import type { SuperadminSecurityOperationsPanelsProps } from '@/app/frontend_superadmin/superadmin_security/security_threats/types/SuperadminSecurityThreatsOperationsPanelsComponentTypes';

export type SecurityThreatRow = SuperadminSecurityOperationsPanelsProps['failedLogins'][number];

/**
 * Owns live security threat telemetry loading and CSV log export
 * for the SuperAdmin Security Threats module.
 */
export function useSuperadminSecurityThreats() {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');
  const [securityRows, setSecurityRows] = useState<SecurityThreatRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadThreats = useCallback(async (signal?: { active: boolean }) => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetchSecurityThreats();
      if (res && typeof res === 'object' && 'success' in res && !res.success) {
        throw new Error(res.message || 'Failed to load security threats');
      }
      const items = extractSuperadminArray(res) ?? [];
      const normalized = items.map((raw) => {
        const rec = (raw ?? {}) as Record<string, unknown>;
        return {
          id: (rec.id as string | number) ?? '',
          ip: String(rec.ip ?? rec.sourceIp ?? '0.0.0.0'),
          user: String(rec.user ?? (rec.severity ? `${String(rec.severity)} (${String(rec.status ?? 'OPEN')})` : 'System')),
          time: String(rec.time ?? rec.detectedAt ?? ''),
          reason: String(rec.reason ?? rec.description ?? 'Security Anomaly'),
        } as SecurityThreatRow;
      });
      if (!signal || signal.active) {
        setSecurityRows(normalized);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load security threats';
      if (!signal || signal.active) setErrorMessage(msg);
      toast.error(msg, { id: 'superadmin:security_threats:load-error' });
    } finally {
      if (!signal || signal.active) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const signal = { active: true };
    void loadThreats(signal);
    return () => {
      signal.active = false;
    };
  }, [loadThreats]);

  const handleExportLogs = useCallback(() => {
    const cell = (value: unknown) => {
      const s = String(value ?? '');
      return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
    };
    const csv = [
      [tCopy('COPY.SAMPLE_SECURITY_LOG_CLASSIFICATION'), ...Array(SUPERADMIN_SECURITY_OVERVIEW_PAGE_CLIENT_FIELDS.length - 1).fill('')].map(cell).join(','),
      SUPERADMIN_SECURITY_OVERVIEW_PAGE_CLIENT_FIELDS.map(cell).join(','),
      ...securityRows.map((row) =>
        SUPERADMIN_SECURITY_OVERVIEW_PAGE_CLIENT_FIELDS.map((field) => cell(row[field])).join(','),
      ),
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'superadmin_security_threats_logs.csv';
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success('Security threat logs exported', {
      id: 'superadmin:security_threats:export-success',
    });
  }, [securityRows, tCopy]);

  return {
    securityRows,
    loading,
    errorMessage,
    handleExportLogs,
    refetch: () => loadThreats(),
  };
}
