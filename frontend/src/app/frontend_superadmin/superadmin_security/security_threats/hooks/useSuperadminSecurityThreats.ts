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

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMessage(null);
    void fetchSecurityThreats()
      .then((res) => {
        if (!res.success) {
          throw new Error(res.message || 'Failed to load security threats');
        }
        const items = extractSuperadminArray(res);
        if (active && items) {
          setSecurityRows(items as SecurityThreatRow[]);
        }
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : 'Failed to load security threats';
        if (active) setErrorMessage(msg);
        toast.error(msg, { id: 'superadmin:security_threats:load-error' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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
  };
}
