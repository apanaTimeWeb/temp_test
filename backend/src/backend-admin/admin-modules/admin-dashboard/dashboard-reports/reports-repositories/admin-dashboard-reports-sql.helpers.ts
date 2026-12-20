// RESPONSIBILITY: Pure tenant-timezone CTE builder helper for dashboard reports.
// FLOW: read.repository.ts -> admin-dashboard-reports-sql.helpers.ts -> parameterized SQL CTE fragment

import type { AdminDashboardReportRange } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-domain/admin-dashboard-reports.domain.js';

export function buildReportsBoundsCte(range: AdminDashboardReportRange): string {
  let startExpr: string;
  switch (range) {
    case 'thisMonth':
      startExpr = `date_trunc('month', (NOW() AT TIME ZONE tenant_tz.tz))::date`;
      break;
    case 'last3Months':
      startExpr = `(date_trunc('month', (NOW() AT TIME ZONE tenant_tz.tz)) - INTERVAL '2 months')::date`;
      break;
    case 'thisYear':
      startExpr = `date_trunc('year', (NOW() AT TIME ZONE tenant_tz.tz))::date`;
      break;
  }
  return `WITH tenant_tz AS (
  SELECT COALESCE(
    (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
    'Asia/Kolkata'
  ) AS tz
),
bounds AS (
  SELECT tenant_tz.tz, ${startExpr} AS start_date FROM tenant_tz
)`;
}
