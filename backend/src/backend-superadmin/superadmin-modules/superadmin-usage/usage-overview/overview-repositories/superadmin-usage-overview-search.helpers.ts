// RESPONSIBILITY: Shared PG error mapping and safe validation-code helpers for usage-overview (Rule 75 <= 120L).
// FLOW: SuperadminUsageOverviewSearchRepository | UsageListQueryService -> superadmin-usage-overview-search.helpers.ts

import {
  SuperadminUsageOverviewInternalException,
  SuperadminUsageOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-exceptions/superadmin-usage-overview-exceptions.js';

export function mapUsagePgError(err: unknown): never {
  if (err instanceof SuperadminUsageOverviewInternalException || err instanceof SuperadminUsageOverviewValidationException) {
    throw err;
  }
  const obj = err && typeof err === 'object' ? (err as { code?: unknown; driverError?: { code?: unknown } }) : null;
  const code = obj?.code ?? obj?.driverError?.code;
  if (code === '22P02') {
    throw new SuperadminUsageOverviewValidationException('USAGE.OVERVIEW.INVALID_IDENTIFIER');
  }
  throw new SuperadminUsageOverviewInternalException('USAGE.OVERVIEW.QUERY_FAILED');
}

export function formatSafeValidationCode(prefix: string, issues: ReadonlyArray<{ path: PropertyKey[] }>): string {
  const fields = Array.from(
    new Set(issues.map((i) => i.path.map(String).join('.')).filter((n) => /^[a-zA-Z0-9_.]+$/.test(n))),
  );
  return fields.length > 0 ? `${prefix}:${fields.join(',')}` : prefix;
}
