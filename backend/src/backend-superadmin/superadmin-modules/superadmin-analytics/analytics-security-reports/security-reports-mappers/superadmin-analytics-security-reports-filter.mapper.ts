// RESPONSIBILITY: Builds shared parameterized SQL CTEs, LIKE-escaped filter parameters, and allowlisted sort expressions for analytics-security-reports (Rule 7, Rule 92).
// FLOW: analytics/read repositories -> buildSecurityEventsQueryParams/resolveSecuritySortClause -> parameterized PostgreSQL SQL

import { SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SORT_COLUMN_MAP } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';
import {
  escapeLikePattern,
  normalizeFilterSentinel,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-domain/superadmin-analytics-security-reports-calculations.domain.js';

import type { SecurityPostureFilter } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-types/superadmin-analytics-security-reports-types.js';

export const SECURITY_EVENTS_UNION_CTE = `
  WITH unified_events AS (
    SELECT
      ula.id::text AS id, ula.occurred_at AS occurred_at,
      COALESCE(ula.ip_address::text, '0.0.0.0') AS ip_address,
      CASE WHEN UPPER(ula.status) = 'SUCCESS' THEN 'LOGIN_SUCCESS' WHEN UPPER(ula.status) = 'LOCKED' THEN 'ACCOUNT_LOCKED' ELSE 'LOGIN_FAILED' END AS event_type,
      CASE WHEN UPPER(ula.status) = 'LOCKED' THEN 'HIGH' WHEN UPPER(ula.status) = 'FAILED' THEN 'MEDIUM' ELSE 'LOW' END AS severity,
      COALESCE(u.display_name, u.username, 'Unknown User') AS admin_name,
      COALESCE(u.email, '') AS admin_email,
      NULL::uuid AS library_id, 'Platform Core' AS library_name, 'CORE' AS library_code,
      NULL::uuid AS branch_id, 'HQ' AS branch_name, 'Platform' AS plan_name,
      'ACTIVE' AS tenant_status, 'N/A' AS payment_status, 'Platform Network' AS location,
      COALESCE(ula.failure_reason, NULLIF(CONCAT_WS(' / ', ula.browser, ula.device), ''), 'Authentication event') AS details
    FROM public.user_login_attempts ula
    LEFT JOIN public.users u ON u.id = ula.user_id AND u.deleted_at IS NULL
    WHERE ($1::timestamptz IS NULL OR ula.occurred_at >= $1::timestamptz)
      AND ($2::timestamptz IS NULL OR ula.occurred_at <= $2::timestamptz)
    UNION ALL
    SELECT
      al.id::text AS id, al.occurred_at AS occurred_at,
      COALESCE(al.ip_address::text, '0.0.0.0') AS ip_address,
      CASE
        WHEN UPPER(al.operation) LIKE '%EXPORT%' THEN 'DATA_EXPORTED'
        WHEN UPPER(al.operation) LIKE '%ROLE%' OR UPPER(al.operation) LIKE '%PERMISSION%' THEN 'PERMISSION_CHANGED'
        WHEN UPPER(al.operation) LIKE '%LOCK%' THEN 'ACCOUNT_LOCKED'
        WHEN UPPER(al.outcome) IN ('DENIED', 'FAILED') THEN 'SUSPICIOUS_ACTIVITY'
        ELSE 'PERMISSION_CHANGED'
      END AS event_type,
      CASE WHEN UPPER(al.outcome) = 'DENIED' THEN 'CRITICAL' WHEN UPPER(al.outcome) = 'FAILED' THEN 'HIGH' ELSE 'MEDIUM' END AS severity,
      COALESCE(u2.display_name, al.actor_role, 'Superadmin') AS admin_name,
      COALESCE(u2.email, '') AS admin_email,
      al.library_id AS library_id, COALESCE(l.name, 'Platform Core') AS library_name, COALESCE(l.code, 'CORE') AS library_code,
      br_ref.id AS branch_id, COALESCE(br_ref.name, 'HQ') AS branch_name, COALESCE(plan_ref.name, 'Platform') AS plan_name,
      CASE WHEN al.library_id IS NULL THEN 'ACTIVE' ELSE COALESCE(l.status, 'UNKNOWN') END AS tenant_status,
      CASE WHEN al.library_id IS NULL THEN 'N/A' ELSE COALESCE(UPPER(inv_ref.payment_status), 'UNKNOWN') END AS payment_status,
      COALESCE(NULLIF(CONCAT_WS(', ', l.city, l.state), ''), 'Platform Network') AS location,
      COALESCE(al.reason, al.detail, al.operation) AS details
    FROM public.audit_logs al
    LEFT JOIN public.users u2 ON u2.id = al.actor_id AND u2.deleted_at IS NULL
    LEFT JOIN public.libraries l ON l.id = al.library_id AND l.deleted_at IS NULL
    LEFT JOIN LATERAL (
      SELECT b.id, b.name FROM public.branches b
      WHERE b.library_id = al.library_id AND b.deleted_at IS NULL ORDER BY b.name ASC LIMIT 1
    ) br_ref ON TRUE
    LEFT JOIN LATERAL (
      SELECT sp.name FROM public.superadmin_saas_subscriptions sub
      JOIN public.superadmin_saas_plans sp ON sp.id = sub.plan_id AND sp.deleted_at IS NULL
      WHERE sub.library_id = al.library_id AND sub.deleted_at IS NULL ORDER BY sub.starts_at DESC LIMIT 1
    ) plan_ref ON TRUE
    LEFT JOIN LATERAL (
      SELECT inv.status AS payment_status FROM public.superadmin_billing_invoices_records inv
      WHERE inv.library_id = al.library_id::text AND inv.deleted_at IS NULL
      ORDER BY inv.updated_at DESC, inv.id DESC LIMIT 1
    ) inv_ref ON TRUE
    WHERE ($1::timestamptz IS NULL OR al.occurred_at >= $1::timestamptz)
      AND ($2::timestamptz IS NULL OR al.occurred_at <= $2::timestamptz)
  ),
  filtered_events AS (
    SELECT * FROM unified_events
    WHERE ($3::uuid IS NULL OR library_id = $3::uuid)
      AND ($4::text IS NULL OR UPPER(severity) = UPPER($4::text) OR UPPER(event_type) = UPPER($4::text) OR UPPER(tenant_status) = UPPER($4::text))
      AND ($5::text IS NULL OR ip_address ILIKE $5::text ESCAPE '\\' OR admin_name ILIKE $5::text ESCAPE '\\' OR admin_email ILIKE $5::text ESCAPE '\\' OR details ILIKE $5::text ESCAPE '\\' OR event_type ILIKE $5::text ESCAPE '\\' OR library_name ILIKE $5::text ESCAPE '\\' OR library_code ILIKE $5::text ESCAPE '\\')
      AND ($6::text IS NULL OR admin_name = $6::text)
      AND ($7::text IS NULL OR library_name = $7::text OR branch_name = $7::text OR branch_id::text = $7::text)
      AND ($8::text IS NULL OR UPPER(plan_name) = UPPER($8::text))
      AND ($9::text IS NULL OR UPPER(payment_status) = UPPER($9::text))
  )
`;

export function buildSecurityEventsQueryParams(filter: SecurityPostureFilter): Array<string | null> {
  const trimmedSearch = filter.searchQuery?.trim();
  const searchPattern = trimmedSearch ? `%${escapeLikePattern(trimmedSearch)}%` : null;
  return [
    filter.startDate ?? null,
    filter.endDate ?? null,
    normalizeFilterSentinel(filter.libraryId) ?? null,
    normalizeFilterSentinel(filter.status) ?? null,
    searchPattern,
    normalizeFilterSentinel(filter.adminId) ?? null,
    normalizeFilterSentinel(filter.branchId) ?? null,
    normalizeFilterSentinel(filter.plan) ?? null,
    normalizeFilterSentinel(filter.paymentStatus) ?? null,
  ];
}

export function resolveSecuritySortClause(sortBy?: string, sortOrder?: 'asc' | 'desc'): { column: string; direction: 'ASC' | 'DESC' } {
  const column =
    sortBy && Object.hasOwn(SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SORT_COLUMN_MAP, sortBy)
      ? SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SORT_COLUMN_MAP[sortBy]
      : 'occurred_at';
  return { column, direction: sortOrder === 'asc' ? 'ASC' : 'DESC' };
}
