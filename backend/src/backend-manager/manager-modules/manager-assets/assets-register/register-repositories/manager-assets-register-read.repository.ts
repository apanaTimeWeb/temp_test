// RESPONSIBILITY: Concern-split parameterized SQL read repository for manager assets register (Rules 7, 0G, 29, 71, 95).
// FLOW: ManagerAssetsRegisterService -> ManagerAssetsRegisterReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_ASSETS_REGISTER_DEFAULT_TIMEZONE } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-constants/manager-assets-register.constants.js';
import { ManagerAssetsRegisterMapper } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-mappers/manager-assets-register.mapper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAssetRegisterDomain } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-domain/manager-assets-register.domain.js';
import type {
  ManagerAssetRegisterListFilters,
  ManagerAssetRegisterListResult,
  ManagerAssetRegisterRow,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-types/manager-assets-register.types.js';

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
      params.push(query.status);
      where += ` AND status::text = $${params.length}::text`;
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
}
