// RESPONSIBILITY: Concern-split parameterized SQL read repository for manager assets register (Rules 7, 0G, 29, 71, 95).
// FLOW: ManagerAssetsRegisterService -> ManagerAssetsRegisterReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  MANAGER_ASSETS_REGISTER_DEFAULT_CURRENCY,
  MANAGER_ASSETS_REGISTER_DEFAULT_TIMEZONE,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-constants/manager-assets-register.constants.js';
import { ManagerAssetsRegisterMapper } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-mappers/manager-assets-register.mapper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAssetRegisterDomain } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-domain/manager-assets-register.domain.js';
import type {
  ManagerAssetRegisterKpisResult,
  ManagerAssetRegisterListFilters,
  ManagerAssetRegisterListResult,
  ManagerAssetRegisterRow,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-types/manager-assets-register.types.js';

function escapeLikePattern(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

export const ASSET_REGISTER_SELECT_COLS = `
  id::text AS id, branch_id::text AS "branchId", asset_code AS "assetCode", name, category,
  location_within_branch AS "locationWithinBranch", purchase_date::text AS "purchaseDate",
  purchase_cost_minor::text AS "purchaseCostMinor", current_book_value_minor::text AS "currentBookValueMinor",
  currency, vendor_name AS "vendorName", warranty_expiry_date::text AS "warrantyExpiryDate",
  amc_status::text AS "amcStatus", status::text AS status, serial_number AS "serialNumber", notes`;

/**
 * [Scope: TENANT_DB] Read-only queries across admin_assets, branches, admin_branch_settings, and libraries timezone.
 */
@Injectable()
export class ManagerAssetsRegisterReadRepository {
  /**
   * Resolves the current YYYY-MM-DD business date in the tenant IANA timezone (Rules 71, 124).
   */
  async resolveTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
    const rows = (await manager.query(
      `SELECT (NOW() AT TIME ZONE COALESCE(
         (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
         $2::text
       ))::date::text AS "businessDate"`,
      [libraryId, MANAGER_ASSETS_REGISTER_DEFAULT_TIMEZONE],
    )) as Array<{ businessDate?: string }>;
    return rows[0]?.businessDate ?? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  }

  /**
   * Checks whether a branch UUID belongs to the authenticated library tenant.
   */
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS found FROM public.branches
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId],
    )) as Array<{ found: number }>;
    return rows.length > 0;
  }

  /**
   * Resolves the tenant's default branch ID when a library-scoped admin omits branchId on create.
   */
  async resolveDefaultBranchId(manager: EntityManager, libraryId: string): Promise<string | null> {
    const settingsRows = (await manager.query(
      `SELECT branch_id::text AS "branchId" FROM public.admin_branch_settings
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC, id ASC LIMIT 1`,
      [libraryId],
    )) as Array<{ branchId: string }>;
    if (settingsRows[0]?.branchId) return settingsRows[0].branchId;

    const branchRows = (await manager.query(
      `SELECT id::text AS "branchId" FROM public.branches
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC, id ASC LIMIT 1`,
      [libraryId],
    )) as Array<{ branchId: string }>;
    return branchRows[0]?.branchId ?? null;
  }

  /**
   * Lists paginated assets scoped by libraryId, optional/forced branchId, and canonical PG enum status.
   */
  async listAssets(
    manager: EntityManager,
    libraryId: string,
    query: ManagerAssetRegisterListFilters,
  ): Promise<ManagerAssetRegisterListResult> {
    const params: unknown[] = [libraryId];
    let where = `library_id = $1::uuid AND deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND branch_id = $${params.length}::uuid`;
    }
    if (query.status) {
      if (query.status === 'OPERATIONAL' || query.status === 'ACTIVE') {
        where += ` AND status::text IN ('OPERATIONAL', 'ACTIVE')`;
      } else if (query.status === 'DISPOSED' || query.status === 'RETIRED') {
        where += ` AND status::text IN ('DISPOSED', 'RETIRED')`;
      } else {
        params.push(query.status);
        where += ` AND status::text = $${params.length}::text`;
      }
    }
    if (query.category?.trim()) {
      params.push(query.category.trim());
      where += ` AND category = $${params.length}`;
    }
    if (query.search?.trim()) {
      params.push(`%${escapeLikePattern(query.search.trim())}%`);
      const idx = `$${params.length}`;
      where += ` AND (name ILIKE ${idx} ESCAPE '\\' OR asset_code ILIKE ${idx} ESCAPE '\\' OR serial_number ILIKE ${idx} ESCAPE '\\' OR vendor_name ILIKE ${idx} ESCAPE '\\' OR location_within_branch ILIKE ${idx} ESCAPE '\\')`;
    }
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 100)));
    const offset = (page - 1) * limit;

    const [countRows, rows] = await Promise.all([
      manager.query(
        `SELECT COUNT(*)::int AS total FROM public.admin_assets WHERE ${where}`,
        params,
      ) as Promise<Array<{ total: number }>>,
      manager.query(
        `SELECT ${ASSET_REGISTER_SELECT_COLS}
           FROM public.admin_assets
          WHERE ${where}
          ORDER BY created_at DESC, id DESC
          LIMIT $${params.length + 1}::int OFFSET $${params.length + 2}::int`,
        [...params, limit, offset],
      ) as Promise<ManagerAssetRegisterRow[]>,
    ]);

    return {
      items: rows.map((row) => ManagerAssetsRegisterMapper.toDomain(row)),
      total: Number(countRows[0]?.total ?? 0),
      page,
      limit,
    };
  }

  /**
   * Loads a single asset strictly scoped by libraryId and optional/forced branchId.
   */
  async findById(
    manager: EntityManager,
    libraryId: string,
    id: string,
    branchId?: string,
  ): Promise<ManagerAssetRegisterDomain | undefined> {
    const rows = (await manager.query(
      `SELECT ${ASSET_REGISTER_SELECT_COLS}
         FROM public.admin_assets
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid)
          AND deleted_at IS NULL LIMIT 1`,
      [libraryId, id, branchId ?? null],
    )) as ManagerAssetRegisterRow[];
    return rows[0] ? ManagerAssetsRegisterMapper.toDomain(rows[0]) : undefined;
  }

  /**
   * Computes exact SQL-aggregated KPIs scoped to libraryId and optional/forced branchId (zero client truncation).
   */
  async getKpis(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<ManagerAssetRegisterKpisResult> {
    const params: unknown[] = [libraryId, MANAGER_ASSETS_REGISTER_DEFAULT_CURRENCY];
    let branchSql = '';
    if (branchId) {
      params.push(branchId);
      branchSql = ` AND branch_id = $${params.length}::uuid`;
    }
    const rows = (await manager.query(
      `SELECT
         COUNT(*)::int AS total_assets,
         COUNT(*) FILTER (WHERE status::text IN ('OPERATIONAL', 'ACTIVE'))::int AS operational_count,
         COUNT(*) FILTER (WHERE status::text = 'MAINTENANCE_REQUIRED')::int AS maintenance_required_count,
         COUNT(*) FILTER (WHERE status::text = 'UNDER_REPAIR')::int AS under_repair_count,
         COUNT(*) FILTER (WHERE status::text IN ('DISPOSED', 'RETIRED'))::int AS disposed_count,
         CASE WHEN COUNT(DISTINCT currency) FILTER (WHERE status::text NOT IN ('DISPOSED', 'RETIRED')) > 1 THEN '0'
              ELSE COALESCE(SUM(current_book_value_minor) FILTER (WHERE status::text NOT IN ('DISPOSED', 'RETIRED')), 0)::text END AS total_book_value_minor,
         CASE WHEN COUNT(DISTINCT currency) FILTER (WHERE status::text NOT IN ('DISPOSED', 'RETIRED')) > 1 THEN 'MIXED'
              ELSE COALESCE(MAX(currency) FILTER (WHERE status::text NOT IN ('DISPOSED', 'RETIRED')), $2::text) END AS currency
       FROM public.admin_assets
       WHERE library_id = $1::uuid AND deleted_at IS NULL${branchSql}`,
      params,
    )) as Array<{
      total_assets?: number;
      operational_count?: number;
      maintenance_required_count?: number;
      under_repair_count?: number;
      disposed_count?: number;
      total_book_value_minor?: string;
      currency?: string;
    }>;
    const row = rows[0];
    return {
      totalAssets: Number(row?.total_assets ?? 0),
      operationalCount: Number(row?.operational_count ?? 0),
      maintenanceRequiredCount: Number(row?.maintenance_required_count ?? 0),
      underRepairCount: Number(row?.under_repair_count ?? 0),
      disposedCount: Number(row?.disposed_count ?? 0),
      totalBookValueMinor: String(row?.total_book_value_minor ?? '0'),
      currency: row?.currency ?? MANAGER_ASSETS_REGISTER_DEFAULT_CURRENCY,
    };
  }
}
