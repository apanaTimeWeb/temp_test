// RESPONSIBILITY: Builds shared parameterized SQL joins, WHERE clauses, LIKE-escaped filter parameters, and allowlisted sort expressions for analytics-usage-reports (Rule 7, Rule 92).
// FLOW: analytics repository -> filter.mapper.ts -> parameterized PostgreSQL SQL

import { SUPERADMIN_ANALYTICS_USAGE_REPORTS_SORT_COLUMN_MAP } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';
import {
  escapeLikePattern,
  normalizeFilterSentinel,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-domain/superadmin-analytics-usage-reports-calculations.domain.js';

import type { UsageMetricsFilter } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-types/superadmin-analytics-usage-reports-types.js';

export const USAGE_FROM_JOINS = `
  FROM public.libraries l
  LEFT JOIN LATERAL (
    SELECT s.plan_id FROM public.superadmin_saas_subscriptions s
    WHERE s.library_id = l.id AND s.deleted_at IS NULL
    ORDER BY s.starts_at DESC, s.created_at DESC LIMIT 1
  ) sub ON true
  LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
  LEFT JOIN LATERAL (
    SELECT i.status AS payment_status FROM public.superadmin_billing_invoices_records i
    WHERE i.library_id = l.id::text AND i.deleted_at IS NULL
    ORDER BY i.updated_at DESC, i.id DESC LIMIT 1
  ) inv ON true
  LEFT JOIN LATERAL (
    SELECT count(*)::int AS branch_count, MIN(b.name) AS primary_branch_name,
           BOOL_OR(b.id::text = $9::text OR b.name = $9::text) AS matches_branch
    FROM public.branches b WHERE b.library_id = l.id AND b.deleted_at IS NULL
  ) br ON true
  LEFT JOIN LATERAL (
    SELECT count(*)::int AS api_calls, MAX(al.occurred_at) AS last_event_at
    FROM public.audit_logs al
    WHERE al.library_id = l.id
      AND ($2::timestamptz IS NULL OR al.occurred_at >= $2::timestamptz)
      AND ($3::timestamptz IS NULL OR al.occurred_at <= $3::timestamptz)
  ) act ON true
`;

export const USAGE_WHERE_CLAUSE = `
  l.deleted_at IS NULL
  AND ($1::uuid IS NULL OR l.id = $1::uuid)
  AND (
    $4::text IS NULL
    OR (UPPER($4::text) = 'ACTIVE' AND UPPER(l.status) IN ('ACTIVE', 'TRIAL'))
    OR (UPPER($4::text) = 'SUSPENDED' AND UPPER(l.status) = 'SUSPENDED')
    OR (UPPER($4::text) = 'PROVISIONING' AND UPPER(l.status) IN ('DRAFT', 'PROVISIONING'))
    OR (UPPER($4::text) = 'DORMANT' AND UPPER(l.status) NOT IN ('ACTIVE', 'TRIAL', 'SUSPENDED', 'DRAFT', 'PROVISIONING'))
    OR UPPER(l.status) = UPPER($4::text)
  )
  AND ($5::text IS NULL OR COALESCE(p.name, 'Standard') = $5::text)
  AND ($6::text IS NULL OR UPPER(COALESCE(inv.payment_status, 'PENDING')) = UPPER($6::text))
  AND (
    $7::text IS NULL
    OR l.name ILIKE $7::text ESCAPE '\\'
    OR l.code ILIKE $7::text ESCAPE '\\'
    OR COALESCE(l.contact_email, '') ILIKE $7::text ESCAPE '\\'
    OR COALESCE(l.owner_name, '') ILIKE $7::text ESCAPE '\\'
    OR COALESCE(br.primary_branch_name, '') ILIKE $7::text ESCAPE '\\'
  )
  AND ($8::text IS NULL OR COALESCE(NULLIF(BTRIM(l.owner_name), ''), l.name) = $8::text)
  AND ($9::text IS NULL OR COALESCE(NULLIF(BTRIM(l.city), ''), 'HQ') = $9::text OR COALESCE(br.matches_branch, false) = true)
`;

export function buildUsageQueryParams(filter: UsageMetricsFilter): Array<string | null> {
  const trimmedSearch = filter.searchQuery?.trim();
  const searchPattern = trimmedSearch ? `%${escapeLikePattern(trimmedSearch)}%` : null;
  return [
    normalizeFilterSentinel(filter.libraryId) ?? null,
    filter.startDate ?? null,
    filter.endDate ?? null,
    normalizeFilterSentinel(filter.status) ?? null,
    normalizeFilterSentinel(filter.plan) ?? null,
    normalizeFilterSentinel(filter.paymentStatus) ?? null,
    searchPattern,
    normalizeFilterSentinel(filter.adminId) ?? null,
    normalizeFilterSentinel(filter.branchId) ?? null,
  ];
}

export function resolveUsageSortClause(sortBy?: string, sortOrder?: 'asc' | 'desc'): { column: string; direction: 'ASC' | 'DESC' } {
  const column =
    sortBy && Object.hasOwn(SUPERADMIN_ANALYTICS_USAGE_REPORTS_SORT_COLUMN_MAP, sortBy)
      ? SUPERADMIN_ANALYTICS_USAGE_REPORTS_SORT_COLUMN_MAP[sortBy]
      : 'COALESCE(act.api_calls, 0)';
  return { column, direction: sortOrder === 'asc' ? 'ASC' : 'DESC' };
}
