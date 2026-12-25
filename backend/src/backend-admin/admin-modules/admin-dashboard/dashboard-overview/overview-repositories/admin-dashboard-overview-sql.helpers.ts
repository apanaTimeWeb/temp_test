// RESPONSIBILITY: Pure tenant-timezone CTE and date-window SQL builder helper for dashboard overview.
// FLOW: read.repository.ts -> admin-dashboard-overview-sql.helpers.ts -> parameterized SQL fragments

import type { DashboardWindowOptions } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-types/admin-dashboard-overview.types.js';

export const TENANT_TODAY_CTE = `WITH tenant_tz AS (
  SELECT COALESCE(
    (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
    $2::text
  ) AS tz
),
bounds AS (
  SELECT tenant_tz.tz, (NOW() AT TIME ZONE tenant_tz.tz)::date AS today FROM tenant_tz
)`;

export interface ResolvedDateWindowBindings {
  readonly startIdx: number | null;
  readonly endIdx: number | null;
}

export function bindDashboardDateWindow(
  opts: DashboardWindowOptions | undefined,
  params: unknown[],
): ResolvedDateWindowBindings {
  if (opts?.range !== 'custom') return { startIdx: null, endIdx: null };
  let startIdx: number | null = null;
  let endIdx: number | null = null;
  if (opts.startDate) {
    params.push(opts.startDate);
    startIdx = params.length;
  }
  if (opts.endDate) {
    params.push(opts.endDate);
    endIdx = params.length;
  }
  return { startIdx, endIdx };
}

export function buildDateWindowPredicate(
  colName: string,
  range: string | undefined,
  bindings: ResolvedDateWindowBindings,
): string {
  const safeRange = range ?? 'this_month';
  if (safeRange === 'today') {
    return ` AND ${colName}::date = bounds.today`;
  }
  if (safeRange === 'this_week') {
    return ` AND ${colName}::date >= date_trunc('week', bounds.today::timestamp)::date AND ${colName}::date <= bounds.today`;
  }
  if (safeRange === 'last3Months') {
    return ` AND ${colName}::date >= (date_trunc('month', bounds.today::timestamp) - INTERVAL '2 months')::date`;
  }
  if (safeRange === 'thisYear') {
    return ` AND ${colName}::date >= date_trunc('year', bounds.today::timestamp)::date`;
  }
  if (safeRange === 'custom' && (bindings.startIdx !== null || bindings.endIdx !== null)) {
    let sql = '';
    if (bindings.startIdx !== null) sql += ` AND ${colName}::date >= $${bindings.startIdx}::date`;
    if (bindings.endIdx !== null) sql += ` AND ${colName}::date <= $${bindings.endIdx}::date`;
    return sql;
  }
  return ` AND ${colName}::date >= date_trunc('month', bounds.today::timestamp)::date AND ${colName}::date < (date_trunc('month', bounds.today::timestamp) + INTERVAL '1 month')::date`;
}
