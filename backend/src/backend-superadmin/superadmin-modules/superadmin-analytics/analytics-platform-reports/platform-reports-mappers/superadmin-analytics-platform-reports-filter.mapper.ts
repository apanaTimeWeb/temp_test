// RESPONSIBILITY: Shared SQL FROM/WHERE builder and allowlisted sort resolver for analytics-platform-reports (Rule 92).
// FLOW: ReadRepository | AnalyticsRepository -> superadmin-analytics-platform-reports-filter.mapper.ts -> parameterized SQL

import { SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SORT_COLUMN_MAP } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';
import { escapeLikePattern } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-domain/superadmin-analytics-platform-reports.domain.js';

import type { PlatformLibraryLifecycleFilter } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-types/superadmin-analytics-platform-reports.types.js';

export const PLATFORM_LIBRARIES_FROM_JOINS = `
  FROM public.libraries l
  LEFT JOIN LATERAL (
    SELECT count(*)::int AS branch_count
    FROM public.branches b
    WHERE b.library_id = l.id AND b.deleted_at IS NULL
  ) br ON true
  LEFT JOIN LATERAL (
    SELECT s.plan_id
    FROM public.superadmin_saas_subscriptions s
    WHERE s.library_id = l.id AND s.deleted_at IS NULL
    ORDER BY s.created_at DESC
    LIMIT 1
  ) sub ON true
  LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
  LEFT JOIN LATERAL (
    SELECT i.status AS payment_status
    FROM public.superadmin_billing_invoices_records i
    WHERE i.library_id = l.id::text AND i.deleted_at IS NULL
    ORDER BY
      COALESCE(
        CASE WHEN i.invoice_date ~ '^\\d{4}-\\d{2}-\\d{2}$' THEN i.invoice_date::date ELSE NULL END,
        (i.updated_at AT TIME ZONE 'UTC')::date
      ) DESC,
      i.updated_at DESC,
      i.id DESC
    LIMIT 1
  ) inv ON true
`;

/**
 * Shared parameterized WHERE predicate and parameter list for platform analytics queries.
 * Edge Cases: Escapes LIKE wildcards with `ESCAPE '\'`.
 */
export function buildPlatformLibraryFilterPredicate(filter: PlatformLibraryLifecycleFilter): {
  readonly whereClause: string;
  readonly params: Array<string | null>;
} {
  const trimmedSearch = filter.searchQuery?.trim();
  const searchPattern = trimmedSearch ? `%${escapeLikePattern(trimmedSearch)}%` : null;
  const params: Array<string | null> = [
    filter.libraryId ?? null,
    filter.startDate ?? null,
    filter.endDate ?? null,
    filter.status ?? null,
    filter.plan ?? null,
    filter.paymentStatus ?? null,
    searchPattern,
    filter.adminId ?? null,
    filter.branchId ?? null,
  ];
  const endOp = filter.endExclusive ? '<' : '<=';
  const whereClause = `
    l.deleted_at IS NULL
    AND ($1::uuid IS NULL OR l.id = $1::uuid)
    AND ($2::timestamptz IS NULL OR l.created_at >= $2::timestamptz)
    AND ($3::timestamptz IS NULL OR l.created_at ${endOp} $3::timestamptz)
    AND (
      $4::text IS NULL
      OR (UPPER($4::text) = 'ACTIVE' AND UPPER(l.status) IN ('ACTIVE', 'TRIAL'))
      OR (UPPER($4::text) = 'SUSPENDED' AND UPPER(l.status) = 'SUSPENDED')
      OR (UPPER($4::text) = 'CHURNED' AND UPPER(l.status) IN ('CHURNED', 'ARCHIVED'))
      OR (UPPER($4::text) = 'INACTIVE' AND UPPER(l.status) NOT IN ('ACTIVE', 'TRIAL', 'SUSPENDED', 'CHURNED', 'ARCHIVED'))
      OR UPPER(l.status) = UPPER($4::text)
    )
    AND ($5::text IS NULL OR COALESCE(p.name, 'Unassigned') = $5::text)
    AND ($6::text IS NULL OR UPPER(COALESCE(inv.payment_status, 'PENDING')) = UPPER($6::text))
    AND (
      $7::text IS NULL
      OR l.name ILIKE $7::text ESCAPE '\\'
      OR l.code ILIKE $7::text ESCAPE '\\'
      OR COALESCE(l.owner_name, '') ILIKE $7::text ESCAPE '\\'
      OR COALESCE(l.city, '') ILIKE $7::text ESCAPE '\\'
      OR COALESCE(l.contact_email, '') ILIKE $7::text ESCAPE '\\'
    )
    AND ($8::text IS NULL OR COALESCE(NULLIF(BTRIM(l.owner_name), ''), l.name) = $8::text)
    AND ($9::text IS NULL OR COALESCE(NULLIF(BTRIM(l.city), ''), 'Default') = $9::text)
  `;
  return { whereClause, params };
}

/**
 * Resolves an allowlisted SQL ORDER BY expression using own-property lookup (Rule 92).
 */
export function resolvePlatformSortExpression(sortBy?: string): string {
  if (sortBy && Object.hasOwn(SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SORT_COLUMN_MAP, sortBy)) {
    return SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SORT_COLUMN_MAP[sortBy];
  }
  return SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SORT_COLUMN_MAP.createdDate;
}
