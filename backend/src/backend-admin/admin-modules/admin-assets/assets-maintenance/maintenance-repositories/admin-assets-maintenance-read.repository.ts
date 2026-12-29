// RESPONSIBILITY: Read-only parameterized SQL repository for cross-branch manager_asset_maintenance_logs views.
// FLOW: AdminAssetsMaintenanceService -> AdminAssetsMaintenanceReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { ADMIN_ASSETS_MAINTENANCE_DEFAULT_CURRENCY } from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-constants/admin-assets-maintenance.constants.js';
import {
  escapeLikePattern,
  mapMaintenanceKpisRowToDomain,
  mapMaintenanceRowToDomain,
} from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-mappers/admin-assets-maintenance.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminAssetMaintenanceKpisDomain,
  AdminAssetMaintenanceLogDomain,
} from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-domain/admin-assets-maintenance.domain.js';
import type {
  AdminAssetMaintenanceKpisSqlRow,
  AdminAssetMaintenanceListFilter,
  AdminAssetMaintenanceSqlRow,
} from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-types/admin-assets-maintenance.types.js';

const BASE_FROM_SQL = `FROM public.manager_asset_maintenance_logs m
  LEFT JOIN public.branches b ON b.id = m.branch_id AND b.library_id = m.library_id AND b.deleted_at IS NULL
  LEFT JOIN public.admin_assets a ON a.id = m.asset_id AND a.library_id = m.library_id AND a.deleted_at IS NULL`;

const SELECT_COLS_SQL = `m.id,
  m.library_id,
  m.branch_id,
  b.name AS branch_name,
  m.asset_id,
  a.asset_code,
  a.name AS asset_name,
  m.expense_id,
  m.issue,
  m.reported_date::text AS reported_date,
  m.scheduled_date::text AS scheduled_date,
  m.completed_date::text AS completed_date,
  m.vendor_name,
  m.cost_minor::text AS cost_minor,
  m.currency,
  m.status::text AS status,
  m.priority,
  m.maintenance_type,
  m.auto_post_to_expenses,
  m.expense_payment_source,
  m.revision,
  m.created_at,
  m.updated_at`;

/**
 * [Scope: TENANT_DB] Strictly tenant-scoped read-only queries on public.manager_asset_maintenance_logs.
 */
@Injectable()
export class AdminAssetsMaintenanceReadRepository {
  async listLogs(
    manager: EntityManager,
    filter: AdminAssetMaintenanceListFilter,
  ): Promise<{ items: AdminAssetMaintenanceLogDomain[]; total: number }> {
    const params: unknown[] = [filter.libraryId];
    let filterSql = '';

    if (filter.branchId) {
      params.push(filter.branchId);
      filterSql += ` AND m.branch_id = $${params.length}::uuid`;
    }
    if (filter.status) {
      if (filter.status === 'PENDING') {
        filterSql += ` AND m.status::text IN ('PENDING', 'OPEN')`;
      } else {
        params.push(filter.status);
        filterSql += ` AND m.status::text = $${params.length}::text`;
      }
    }
    if (filter.priority) {
      params.push(filter.priority);
      filterSql += ` AND m.priority = $${params.length}::text`;
    }
    if (filter.maintenanceType) {
      params.push(filter.maintenanceType);
      filterSql += ` AND m.maintenance_type = $${params.length}::text`;
    }
    if (filter.search) {
      params.push(`%${escapeLikePattern(filter.search)}%`);
      const idx = `$${params.length}`;
      filterSql += ` AND (COALESCE(a.name, '') ILIKE ${idx} ESCAPE '\\' OR COALESCE(a.asset_code, '') ILIKE ${idx} ESCAPE '\\' OR COALESCE(b.name, '') ILIKE ${idx} ESCAPE '\\' OR m.issue ILIKE ${idx} ESCAPE '\\' OR COALESCE(m.vendor_name, '') ILIKE ${idx} ESCAPE '\\')`;
    }

    const safePage = Number.isSafeInteger(filter.page) && filter.page >= 1 ? filter.page : 1;
    const safeLimit = Number.isSafeInteger(filter.limit) ? Math.min(100, Math.max(1, filter.limit)) : 50;
    const offset = (safePage - 1) * safeLimit;

    const whereSql = `WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL${filterSql}`;
    const [countRows, rows] = await Promise.all([
      manager.query(`SELECT COUNT(*)::int AS total ${BASE_FROM_SQL} ${whereSql}`, params) as Promise<
        Array<{ total?: number }>
      >,
      manager.query(
        `SELECT ${SELECT_COLS_SQL} ${BASE_FROM_SQL} ${whereSql} ORDER BY m.reported_date DESC, m.created_at DESC, m.id DESC LIMIT $${params.length + 1}::int OFFSET $${params.length + 2}::int`,
        [...params, safeLimit, offset],
      ) as Promise<AdminAssetMaintenanceSqlRow[]>,
    ]);

    return {
      items: rows.map(mapMaintenanceRowToDomain),
      total: Number(countRows[0]?.total ?? 0),
    };
  }

  async getKpis(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<AdminAssetMaintenanceKpisDomain> {
    const params: unknown[] = [libraryId, ADMIN_ASSETS_MAINTENANCE_DEFAULT_CURRENCY];
    let branchSql = '';
    if (branchId) {
      params.push(branchId);
      branchSql = ` AND m.branch_id = $${params.length}::uuid`;
    }

    const rows = (await manager.query(
      `SELECT
         COUNT(*)::int AS total_logs,
         COUNT(*) FILTER (WHERE m.status::text IN ('PENDING', 'OPEN'))::int AS pending_count,
         COUNT(*) FILTER (WHERE m.status::text = 'IN_PROGRESS')::int AS in_progress_count,
         COUNT(*) FILTER (WHERE m.status::text = 'COMPLETED')::int AS completed_count,
         CASE WHEN COUNT(DISTINCT m.currency) FILTER (WHERE m.status::text = 'COMPLETED') > 1 THEN '0'
              ELSE COALESCE(SUM(m.cost_minor) FILTER (WHERE m.status::text = 'COMPLETED'), 0)::text END AS completed_cost_minor,
         CASE WHEN COUNT(DISTINCT m.currency) FILTER (WHERE m.status::text = 'COMPLETED') > 1 THEN 'MIXED'
              ELSE COALESCE(MAX(m.currency) FILTER (WHERE m.status::text = 'COMPLETED'), $2::text) END AS currency
       FROM public.manager_asset_maintenance_logs m
       WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL${branchSql}`,
      params,
    )) as AdminAssetMaintenanceKpisSqlRow[];

    return mapMaintenanceKpisRowToDomain(rows[0]);
  }
}
