'use client';
// DATA FLOW: AdminSettingsSecurityAuditTrailPanel -> useAdminSecurityFraudAlertsQuery -> admin_settings_security.api.

import { ADMIN_SETTINGS_SECURITY_QUERY_KEYS } from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.query_keys';
import { fetchAdminSecurityFraudAlerts } from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.api';
import type { AntiFraudAuditRecord } from '@/app/frontend_admin/admin_settings/settings_security/types/AdminSettingsSecurityTypes';
import { displayValue } from '@/lib/display_value';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

function normalizeFraudSeverity(raw: unknown): AntiFraudAuditRecord['severity'] {
  const val = String(raw ?? 'HIGH_RISK').toUpperCase();
  if (val === 'LOW_INFO' || val === 'LOW_RISK') return 'LOW_INFO';
  if (val === 'MEDIUM_WARNING' || val === 'MEDIUM_RISK') return 'MEDIUM_WARNING';
  return 'HIGH_RISK';
}

export function useAdminSecurityFraudAlertsQuery(branchId?: string) {
  const query = useQuery({
    queryKey: ADMIN_SETTINGS_SECURITY_QUERY_KEYS.fraudAlerts({ branchId }),
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<readonly AntiFraudAuditRecord[]> => {
      const res = await fetchAdminSecurityFraudAlerts(branchId);
      if (!res.success) throw new Error(res.message || 'Failed to load fraud audit trail');
      const rows = Array.isArray(res.data) ? res.data : [];
      return rows.map((raw) => {
        const r = raw as Record<string, unknown>;
        return {
          id: String(r.id ?? ''),
          timestamp: String(r.createdAt ?? ''),
          severity: normalizeFraudSeverity(r.severity),
          entityType: String(r.entityType ?? 'FEE_DISCOUNT') as AntiFraudAuditRecord['entityType'],
          actionTitle: displayValue(r.actionTitle),
          targetEntity: displayValue(r.targetEntity),
          oldValue: displayValue(r.oldValue),
          newValue: displayValue(r.newValue),
          managerName: displayValue(r.managerName),
          managerRole: displayValue(r.managerRole),
          branchName: displayValue(r.branchName ?? r.branchId),
          justificationNotes: displayValue(r.justificationNotes),
          ipAddress: displayValue(r.ipAddress),
        };
      });
    },
  });

  return {
    alerts: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
    reload: query.refetch,
  };
}
