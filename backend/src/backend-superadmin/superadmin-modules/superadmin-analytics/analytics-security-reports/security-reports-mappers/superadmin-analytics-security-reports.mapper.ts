// RESPONSIBILITY: Maps raw PostgreSQL security analytics rows into typed domain DTOs without fabricating missing timestamps (Rule 7, Rule 89).
// FLOW: analytics repository raw rows -> superadmin-analytics-security-reports.mapper.ts -> SecurityAnalyticsAggregateResult

import {
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EVENT_TYPES,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SEVERITIES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';

import type {
  SecurityAnalyticsEventType,
  SecurityAnalyticsSeverity,
  SecurityAuditTrendPoint,
  SecurityEventRow,
  SecurityKpiRow,
  SecurityReportKpis,
  SecurityReportTableRecord,
  SecurityTrendRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-types/superadmin-analytics-security-reports-types.js';

const VALID_EVENT_TYPES = new Set<string>(SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EVENT_TYPES);
const VALID_SEVERITIES = new Set<string>(SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SEVERITIES);

function toIsoOrEmpty(value?: string | Date | null): string {
  if (!value) return '';
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString();
}

export function mapSecurityKpiRow(row: SecurityKpiRow = {}): SecurityReportKpis {
  const totalLogins = Number(row.total_logins ?? 0);
  const failedLogins = Number(row.failed_logins ?? 0);
  const lockedAccounts = Number(row.locked_accounts ?? 0);
  const permissionChanges = Number(row.permission_changes ?? 0);
  const dataExports = Number(row.data_exports ?? 0);
  const suspiciousActivities = Number(row.suspicious_activities ?? 0);
  const distRaw = [
    { category: 'Failed Logins', count: failedLogins },
    { category: 'Suspicious Activity', count: suspiciousActivities },
    { category: 'Permission Changes', count: permissionChanges },
    { category: 'Data Exports', count: dataExports },
  ];
  const distTotal = distRaw.reduce((acc, item) => acc + item.count, 0);

  return {
    totalLogins,
    failedLogins,
    lockedAccounts,
    permissionChanges,
    dataExports,
    suspiciousActivities,
    threatDistribution: distRaw.map((d) => ({
      category: d.category,
      count: d.count,
      percentage: distTotal > 0 ? Math.round((d.count / distTotal) * 1000) / 10 : 0,
    })),
  };
}

export function mapSecurityTrendRows(rows: readonly SecurityTrendRow[]): SecurityAuditTrendPoint[] {
  return rows.map((t) => ({
    period: String(t.period ?? ''),
    successfulLogins: Number(t.successful_logins ?? 0),
    failedLogins: Number(t.failed_logins ?? 0),
    threatEvents: Number(t.threat_events ?? 0),
  }));
}

export function mapSecurityEventRows(rows: readonly SecurityEventRow[]): SecurityReportTableRecord[] {
  return rows.map((r) => {
    const ev = String(r.event_type ?? 'LOGIN_FAILED');
    const sev = String(r.severity ?? 'LOW');
    return {
      id: r.id,
      timestamp: toIsoOrEmpty(r.occurred_at),
      libraryCode: r.library_code ?? 'CORE',
      libraryName: r.library_name ?? 'Platform Core',
      branchName: r.branch_name ?? 'HQ',
      plan: r.plan_name ?? 'Platform',
      status: r.tenant_status ?? 'UNKNOWN',
      paymentStatus: r.payment_status ?? 'UNKNOWN',
      adminName: r.admin_name ?? 'Superadmin',
      adminEmail: r.admin_email ?? '',
      eventType: (VALID_EVENT_TYPES.has(ev) ? ev : 'LOGIN_FAILED') as SecurityAnalyticsEventType,
      severity: (VALID_SEVERITIES.has(sev) ? sev : 'LOW') as SecurityAnalyticsSeverity,
      ipAddress: r.ip_address ?? '0.0.0.0',
      location: r.location ?? 'Platform Network',
      details: r.details ?? '',
    };
  });
}
