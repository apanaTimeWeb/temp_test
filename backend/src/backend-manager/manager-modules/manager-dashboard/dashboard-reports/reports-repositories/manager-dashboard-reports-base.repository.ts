// RESPONSIBILITY: Shared base repository providing branch ownership verification and tenant business date/timezone lookup.
// FLOW: ManagerDashboardReportsRepository -> ManagerDashboardReportsRepositoryBase -> PostgreSQL

import type { EntityManager } from 'typeorm';

const DEFAULT_TIMEZONE = 'Asia/Kolkata';

/**
 * [Scope: TENANT_DB] manager-dashboard-reports-base.repository implementation.
 */
export abstract class ManagerDashboardReportsRepositoryBase {
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
  }

  async resolveTenantBusinessContext(manager: EntityManager, libraryId: string): Promise<{ businessDate: string; timezone: string }> {
    const rows = (await manager.query(
      `SELECT COALESCE(NULLIF(BTRIM(timezone), ''), '${DEFAULT_TIMEZONE}') AS timezone,
              to_char(NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(timezone), ''), '${DEFAULT_TIMEZONE}'), 'YYYY-MM-DD') AS "businessDate"
         FROM public.libraries
        WHERE id = $1::uuid AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId],
    )) as Array<{ timezone?: string; businessDate?: string }>;
    const timezone = typeof rows[0]?.timezone === 'string' && rows[0].timezone.trim() ? rows[0].timezone.trim() : DEFAULT_TIMEZONE;
    const raw = rows[0]?.businessDate;
    const businessDate = typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)
      ? raw
      : new Intl.DateTimeFormat('en-CA', { timeZone: DEFAULT_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    return { businessDate, timezone };
  }

  async resolveTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
    return (await this.resolveTenantBusinessContext(manager, libraryId)).businessDate;
  }
}
