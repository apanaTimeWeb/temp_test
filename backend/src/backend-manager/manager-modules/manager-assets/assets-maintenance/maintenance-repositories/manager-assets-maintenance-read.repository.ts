// RESPONSIBILITY: Concern-split parameterized SQL read repository for manager asset maintenance logs (Rules 7, 0G, 29, 71, 95).
// FLOW: ManagerAssetsMaintenanceService -> ManagerAssetsMaintenanceReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  MANAGER_ASSETS_MAINTENANCE_DEFAULT_CURRENCY,
  MANAGER_ASSETS_MAINTENANCE_DEFAULT_TIMEZONE,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-constants/manager-assets-maintenance.constants.js';
import { ManagerAssetsMaintenanceMapper } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-mappers/manager-assets-maintenance.mapper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAssetMaintenanceDomain } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-domain/manager-assets-maintenance.domain.js';
import type {
  ManagerAssetMaintenanceKpisResult,
  ManagerAssetMaintenanceListFilters,
  ManagerAssetMaintenanceListResult,
  ManagerAssetMaintenanceRow,
  ManagerAssetOptionItem,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-types/manager-assets-maintenance.types.js';

function escapeLikePattern(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

export const MAINTENANCE_SELECT_COLS = `
  l.id::text AS id, l.branch_id::text AS "branchId", l.asset_id::text AS "assetId",
  COALESCE(a.asset_code, '') AS "assetCode", COALESCE(a.name, '') AS "assetName",
  a.location_within_branch AS "locationWithinBranch",
  l.expense_id::text AS "expenseId", l.issue,
  l.reported_date::text AS "reportedDate", l.scheduled_date::text AS "scheduledDate",
  l.completed_date::text AS "completedDate", l.vendor_name AS "vendorName",
  l.cost_minor::text AS "costMinor", l.currency, l.status::text AS status,
  l.priority, l.maintenance_type AS "maintenanceType",
  l.auto_post_to_expenses AS "autoPostToExpenses",
  l.expense_payment_source AS "expensePaymentSource"`;

/**
 * [Scope: TENANT_DB] Read-only queries across manager_asset_maintenance_logs, admin_assets, and libraries timezone.
 */
@Injectable()
export class ManagerAssetsMaintenanceReadRepository {
  /**
   * Resolves the current YYYY-MM-DD business date in the tenant IANA timezone (Rules 71, 124).
   */
  async resolveTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
    const rows = (await manager.query(
      `SELECT (NOW() AT TIME ZONE COALESCE(
         (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
         $2::text
       ))::date::text AS "businessDate"`,
      [libraryId, MANAGER_ASSETS_MAINTENANCE_DEFAULT_TIMEZONE],
    )) as Array<{ businessDate?: string }>;
    return rows[0]?.businessDate ?? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  }

  /**
   * Lists paginated asset maintenance logs scoped by libraryId, optional/forced branchId, and canonical PG enum status.
   */
  async listLogs(
    manager: EntityManager,
    libraryId: string,
    query: ManagerAssetMaintenanceListFilters,
  ): Promise<ManagerAssetMaintenanceListResult> {
    const params: unknown[] = [libraryId];
    let where = `l.library_id = $1::uuid AND l.deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND l.branch_id = $${params.length}::uuid`;
    }
    if (query.status) {
      if (query.status === 'PENDING') {
        where += ` AND l.status::text IN ('PENDING', 'OPEN')`;
      } else {
        params.push(query.status);
        where += ` AND l.status::text = $${params.length}::text`;
      }
    }
    if (query.priority) {
      params.push(query.priority);
      where += ` AND l.priority = $${params.length}::text`;
    }
    if (query.maintenanceType) {
      params.push(query.maintenanceType);
      where += ` AND l.maintenance_type = $${params.length}::text`;
    }
    if (query.search?.trim()) {
      params.push(`%${escapeLikePattern(query.search.trim())}%`);
      const idx = `$${params.length}`;
      where += ` AND (COALESCE(a.name, '') ILIKE ${idx} ESCAPE '\\' OR COALESCE(a.asset_code, '') ILIKE ${idx} ESCAPE '\\' OR l.issue ILIKE ${idx} ESCAPE '\\' OR COALESCE(l.vendor_name, '') ILIKE ${idx} ESCAPE '\\')`;
    }
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 100)));
    const offset = (page - 1) * limit;

    const [countRows, rows] = await Promise.all([
      manager.query(
        `SELECT COUNT(*)::int AS total
           FROM public.manager_asset_maintenance_logs l
           LEFT JOIN public.admin_assets a ON a.id = l.asset_id AND a.library_id = l.library_id
          WHERE ${where}`,
        params,
      ) as Promise<Array<{ total: number }>>,
      manager.query(
        `SELECT ${MAINTENANCE_SELECT_COLS}
           FROM public.manager_asset_maintenance_logs l
           LEFT JOIN public.admin_assets a ON a.id = l.asset_id AND a.library_id = l.library_id
          WHERE ${where}
          ORDER BY l.reported_date DESC, l.created_at DESC, l.id DESC
          LIMIT $${params.length + 1}::int OFFSET $${params.length + 2}::int`,
        [...params, limit, offset],
      ) as Promise<ManagerAssetMaintenanceRow[]>,
    ]);

    return {
      items: rows.map((row) => ManagerAssetsMaintenanceMapper.toDomain(row)),
      total: Number(countRows[0]?.total ?? 0),
      page,
      limit,
    };
  }

  /**
   * Loads a single maintenance log scoped by libraryId (and optional branchId).
   */
  async findById(
    manager: EntityManager,
    libraryId: string,
    id: string,
    branchId?: string,
  ): Promise<ManagerAssetMaintenanceDomain | undefined> {
    const rows = (await manager.query(
      `SELECT ${MAINTENANCE_SELECT_COLS}
         FROM public.manager_asset_maintenance_logs l
         LEFT JOIN public.admin_assets a ON a.id = l.asset_id AND a.library_id = l.library_id
        WHERE l.library_id = $1::uuid AND l.id = $2::uuid
          AND ($3::uuid IS NULL OR l.branch_id = $3::uuid)
          AND l.deleted_at IS NULL LIMIT 1`,
      [libraryId, id, branchId ?? null],
    )) as ManagerAssetMaintenanceRow[];
    return rows[0] ? ManagerAssetsMaintenanceMapper.toDomain(rows[0]) : undefined;
  }

  /**
   * Lists non-deleted assets scoped by libraryId and optional/forced branchId for ticket creation dropdowns.
   */
  async listAssetOptions(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<ManagerAssetOptionItem[]> {
    const params: unknown[] = [libraryId];
    let where = `library_id = $1::uuid AND deleted_at IS NULL AND status::text NOT IN ('RETIRED', 'DISPOSED')`;
    if (branchId) {
      params.push(branchId);
      where += ` AND branch_id = $${params.length}::uuid`;
    }
    return (await manager.query(
      `SELECT id::text AS id, name, category, location_within_branch AS "locationWithinBranch", status::text AS status
         FROM public.admin_assets
        WHERE ${where}
        ORDER BY name ASC, id ASC
        LIMIT 200`,
      params,
    )) as ManagerAssetOptionItem[];
  }

  /** Counts remaining open maintenance tickets (OPEN/PENDING/IN_PROGRESS) for an asset. */
  async countOpenTicketsForAsset(manager: EntityManager, libraryId: string, assetId: string, excludeId?: string): Promise<number> {
    const excludeSql = excludeId ? ` AND id <> $3::uuid` : '';
    const params = excludeId ? [libraryId, assetId, excludeId] : [libraryId, assetId];
    const rows = (await manager.query(
      `SELECT COUNT(*)::int AS cnt FROM public.manager_asset_maintenance_logs
        WHERE library_id = $1::uuid AND asset_id = $2::uuid${excludeSql}
          AND status IN ('OPEN'::public.manager_asset_maintenance_logs_status_enum, 'PENDING'::public.manager_asset_maintenance_logs_status_enum, 'IN_PROGRESS'::public.manager_asset_maintenance_logs_status_enum)
          AND deleted_at IS NULL`,
      params,
    )) as Array<{ cnt: number }>;
    return Number(rows[0]?.cnt ?? 0);
  }

  /** Computes exact SQL-aggregated maintenance KPIs scoped to libraryId and branchId. */
  async getKpis(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<ManagerAssetMaintenanceKpisResult> {
    const params: unknown[] = [libraryId, MANAGER_ASSETS_MAINTENANCE_DEFAULT_CURRENCY];
    let branchSql = '';
    if (branchId) {
      params.push(branchId);
      branchSql = ` AND branch_id = $${params.length}::uuid`;
    }
    const rows = (await manager.query(
      `SELECT
         COUNT(*)::int AS total_logs,
         COUNT(*) FILTER (WHERE status::text IN ('PENDING', 'OPEN'))::int AS pending_count,
         COUNT(*) FILTER (WHERE status::text = 'IN_PROGRESS')::int AS in_progress_count,
         COUNT(*) FILTER (WHERE status::text = 'COMPLETED')::int AS completed_count,
         CASE WHEN COUNT(DISTINCT currency) FILTER (WHERE status::text = 'COMPLETED') > 1 THEN '0'
              ELSE COALESCE(SUM(cost_minor) FILTER (WHERE status::text = 'COMPLETED'), 0)::text END AS completed_cost_minor,
         CASE WHEN COUNT(DISTINCT currency) FILTER (WHERE status::text = 'COMPLETED') > 1 THEN 'MIXED'
              ELSE COALESCE(MAX(currency) FILTER (WHERE status::text = 'COMPLETED'), $2::text) END AS currency
       FROM public.manager_asset_maintenance_logs
       WHERE library_id = $1::uuid AND deleted_at IS NULL${branchSql}`,
      params,
    )) as Array<{
      total_logs?: number;
      pending_count?: number;
      in_progress_count?: number;
      completed_count?: number;
      completed_cost_minor?: string;
      currency?: string;
    }>;
    const row = rows[0];
    return {
      totalLogs: Number(row?.total_logs ?? 0),
      pendingCount: Number(row?.pending_count ?? 0),
      inProgressCount: Number(row?.in_progress_count ?? 0),
      completedCount: Number(row?.completed_count ?? 0),
      completedCostMinor: String(row?.completed_cost_minor ?? '0'),
      currency: row?.currency ?? MANAGER_ASSETS_MAINTENANCE_DEFAULT_CURRENCY,
    };
  }
}
