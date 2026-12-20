// RESPONSIBILITY: Shared SQL FROM/WHERE builder and allowlisted sort resolver for analytics-billing-reports (Rule 92).
// FLOW: ReadRepository | AnalyticsRepository -> superadmin-analytics-billing-reports-filter.mapper.ts -> parameterized SQL

import { SUPERADMIN_ANALYTICS_BILLING_REPORTS_SORT_COLUMN_MAP } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-constants/superadmin-analytics-billing-reports-constants.js';
import { escapeLikePattern } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-domain/superadmin-analytics-billing-reports.domain.js';

import type { BillingInvoiceTotalsFilter } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-types/superadmin-analytics-billing-reports.types.js';

export const BILLING_INVOICE_ANALYTICS_FROM_JOINS = `
  FROM public.superadmin_billing_invoices i
  LEFT JOIN public.libraries l ON l.id = i.library_id AND l.deleted_at IS NULL
  LEFT JOIN public.superadmin_saas_subscriptions s ON s.id = i.subscription_id AND s.deleted_at IS NULL
  LEFT JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
    LEFT JOIN LATERAL (
    SELECT payment_method, provider_reference
    FROM public.superadmin_billing_payment_receipts r
    WHERE r.invoice_id = i.id
    ORDER BY r.occurred_at DESC
    LIMIT 1
  ) pr ON true
`;

/**
 * Shared parameterized WHERE predicate and positional parameter list for invoice analytics queries.
 * Intent: Keep KPI, plan-wise, trend, credit-note, count, and table queries strictly synchronized.
 * Edge Cases: Escapes LIKE wildcards; avoids coercing missing/deleted libraries to ACTIVE status.
 * Side Effects: None.
 * AI Notes: Always pair with aliases i, l, s, p, pr.
 */
export function buildBillingInvoiceFilterPredicate(filter: BillingInvoiceTotalsFilter): {
  readonly whereClause: string;
  readonly params: Array<string | null>;
} {
  const trimmedSearch = filter.searchQuery?.trim();
  const searchPattern = trimmedSearch ? `%${escapeLikePattern(trimmedSearch)}%` : null;
  const params: Array<string | null> = [
    filter.libraryId ?? null,
    filter.startDate ?? null,
    filter.endDate ?? null,
    filter.paymentStatus ?? null,
    filter.plan ?? null,
    searchPattern,
    filter.branchId ?? null,
    filter.status ?? null,
    filter.adminId ?? null,
  ];
  const whereClause = `
    i.deleted_at IS NULL
    AND ($1::uuid IS NULL OR i.library_id = $1::uuid)
    AND ($2::timestamptz IS NULL OR COALESCE(i.issued_at, i.created_at) >= $2::timestamptz)
    AND ($3::timestamptz IS NULL OR COALESCE(i.issued_at, i.created_at) <= $3::timestamptz)
    AND ($4::text IS NULL OR UPPER(COALESCE(i.payment_status, 'PENDING')) = UPPER($4::text))
    AND ($5::text IS NULL OR COALESCE(p.name, 'Custom / Direct') = $5::text)
    AND (
      $6::text IS NULL
      OR COALESCE(i.invoice_number, '') ILIKE $6::text ESCAPE '\\'
      OR COALESCE(l.name, i.billing_name, '') ILIKE $6::text ESCAPE '\\'
      OR COALESCE(pr.provider_reference, '') ILIKE $6::text ESCAPE '\\'
      OR COALESCE(pr.payment_method, 'INVOICE') ILIKE $6::text ESCAPE '\\'
    )
    AND ($7::text IS NULL OR COALESCE(NULLIF(BTRIM(i.billing_name), ''), 'Primary HQ') = $7::text)
    AND ($8::text IS NULL OR UPPER(l.status) = UPPER($8::text))
    AND ($9::text IS NULL OR COALESCE(NULLIF(BTRIM(l.owner_name), ''), l.name) = $9::text)
  `;
  return { whereClause, params };
}

/**
 * Resolves an allowlisted SQL ORDER BY expression using own-property lookup.
 * Intent: Prevent prototype-chain keys or raw user strings from entering SQL ORDER BY.
 * Edge Cases: Falls back to invoiceDate expression on unknown keys.
 * Side Effects: None.
 * AI Notes: Rule 92 allowlist enforcement.
 */
export function resolveBillingSortExpression(sortBy?: string): string {
  if (sortBy && Object.hasOwn(SUPERADMIN_ANALYTICS_BILLING_REPORTS_SORT_COLUMN_MAP, sortBy)) {
    return SUPERADMIN_ANALYTICS_BILLING_REPORTS_SORT_COLUMN_MAP[sortBy];
  }
  return SUPERADMIN_ANALYTICS_BILLING_REPORTS_SORT_COLUMN_MAP.invoiceDate;
}
