// RESPONSIBILITY: Parameterized read-only SQL queries for public.admin_assets and tenant timezone lookup.
// FLOW: AdminAssetsRegisterRepository -> admin-assets-register-read.repository.ts -> PostgreSQL (admin_assets, branches, libraries)

import { ADMIN_ASSETS_REGISTER_DEFAULT_TIMEZONE, ADMIN_ASSETS_REGISTER_WARRANTY_ALERT_DAYS } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-constants/admin-assets-register.constants.js';
import {
  escapeLikePattern,
  mapAdminAssetRowToDomain,
  mapAdminAssetsKpisRowToDomain,
  toDbAmcStatus,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-mappers/admin-assets-register.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminAssetDomain,
  AdminAssetsRegisterKpisDomain,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-domain/admin-assets-register.domain.js';
import type {
  AdminAssetKpisSqlRow,
  AdminAssetListFilter,
  AdminAssetSqlRow,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-types/admin-assets-register.types.js';

const LIST_SELECT_SQL = `SELECT a.*, b.name AS branch_name
  FROM public.admin_assets a
  LEFT JOIN public.branches b ON b.id = a.branch_id AND b.library_id = a.library_id AND b.deleted_at IS NULL
 WHERE a.library_id = $1::uuid AND a.deleted_at IS NULL`;

const BY_ID_SQL = `SELECT a.*, b.name AS branch_name
  FROM public.admin_assets a
  LEFT JOIN public.branches b ON b.id = a.branch_id AND b.library_id = a.library_id AND b.deleted_at IS NULL
 WHERE a.library_id = $1::uuid AND a.id = $2::uuid AND ($3::uuid IS NULL OR a.branch_id = $3::uuid) AND a.deleted_at IS NULL`;

const BY_ID_FOR_UPDATE_SQL = `SELECT a.*,
  (SELECT b.name FROM public.branches b WHERE b.id = a.branch_id AND b.library_id = a.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name
  FROM public.admin_assets a
 WHERE a.library_id = $1::uuid AND a.id = $2::uuid AND ($3::uuid IS NULL OR a.branch_id = $3::uuid) AND a.deleted_at IS NULL
 FOR UPDATE OF a`;

export async function listAdminAssets(
  manager: EntityManager,
  filter: AdminAssetListFilter,
): Promise<{ items: AdminAssetDomain[]; total: number }> {
  const params: unknown[] = [filter.libraryId];
  let filterSql = '';
  if (filter.branchId) {
    params.push(filter.branchId);
    filterSql += ` AND a.branch_id = $${params.length}::uuid`;
  }
  if (filter.category) {
    params.push(filter.category);
    filterSql += ` AND a.category = $${params.length}`;
  }
  if (filter.status) {
    if (filter.status === 'OPERATIONAL') filterSql += ` AND a.status::text IN ('OPERATIONAL', 'ACTIVE')`;
    else if (filter.status === 'DISPOSED') filterSql += ` AND a.status::text IN ('DISPOSED', 'RETIRED')`;
    else { params.push(filter.status); filterSql += ` AND a.status = $${params.length}::public.admin_assets_status_enum`; }
  }
  if (filter.amcStatus) {
    const mappedAmc = toDbAmcStatus(filter.amcStatus);
    if (mappedAmc === 'ACTIVE_AMC') filterSql += ` AND a.amc_status::text IN ('ACTIVE_AMC', 'ACTIVE')`;
    else if (mappedAmc === 'EXPIRED_NO_AMC') filterSql += ` AND a.amc_status::text IN ('EXPIRED_NO_AMC', 'EXPIRED')`;
    else { params.push(mappedAmc); filterSql += ` AND a.amc_status = $${params.length}::public.admin_assets_amc_status_enum`; }
  }
  if (filter.search) {
    params.push(`%${escapeLikePattern(filter.search)}%`);
    const idx = `$${params.length}`;
    filterSql += ` AND (a.name ILIKE ${idx} ESCAPE '\\' OR a.asset_code ILIKE ${idx} ESCAPE '\\' OR a.serial_number ILIKE ${idx} ESCAPE '\\' OR a.vendor_name ILIKE ${idx} ESCAPE '\\' OR b.name ILIKE ${idx} ESCAPE '\\')`;
  }

  const safePage = Number.isSafeInteger(filter.page) && filter.page >= 1 ? filter.page : 1;
  const safeLimit = Number.isSafeInteger(filter.limit) ? Math.min(100, Math.max(1, filter.limit)) : 50;
  const offset = (safePage - 1) * safeLimit;

  const countRows = (await manager.query(
    `SELECT COUNT(*)::int AS total
       FROM public.admin_assets a
       LEFT JOIN public.branches b ON b.id = a.branch_id AND b.library_id = a.library_id AND b.deleted_at IS NULL
      WHERE a.library_id = $1::uuid AND a.deleted_at IS NULL${filterSql}`,
    params,
  )) as Array<{ total?: number }>;
  const total = Number(countRows[0]?.total ?? 0);

  const rows = (await manager.query(
    `${LIST_SELECT_SQL}${filterSql} ORDER BY a.created_at DESC, a.id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, safeLimit, offset],
  )) as AdminAssetSqlRow[];
  return { items: rows.map(mapAdminAssetRowToDomain), total };
}

export async function getAdminAssetsKpis(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
): Promise<AdminAssetsRegisterKpisDomain> {
  const params: unknown[] = [libraryId, ADMIN_ASSETS_REGISTER_DEFAULT_TIMEZONE, ADMIN_ASSETS_REGISTER_WARRANTY_ALERT_DAYS, 'INR'];
  let branchFilter = '';
  if (branchId) {
    params.push(branchId);
    branchFilter = ` AND a.branch_id = $${params.length}::uuid`;
  }
  const rows = (await manager.query(
    `WITH tenant_tz AS (
       SELECT COALESCE(NULLIF(BTRIM(l.timezone), ''), $2::text) AS tz
         FROM public.libraries l
        WHERE l.id = $1::uuid AND l.deleted_at IS NULL
        UNION ALL
       SELECT $2::text AS tz
        LIMIT 1
     )
     SELECT
       COUNT(*) FILTER (WHERE a.status::text NOT IN ('DISPOSED', 'RETIRED'))::int AS total_assets,
       COUNT(*) FILTER (WHERE a.status IN ('OPERATIONAL', 'ACTIVE'))::int AS operational_count,
       COUNT(*) FILTER (WHERE a.status = 'MAINTENANCE_REQUIRED')::int AS maintenance_required_count,
       COUNT(*) FILTER (WHERE a.status = 'UNDER_REPAIR')::int AS under_repair_count,
       COUNT(*) FILTER (WHERE a.status IN ('DISPOSED', 'RETIRED'))::int AS disposed_count,
       COUNT(*) FILTER (WHERE a.status::text NOT IN ('DISPOSED', 'RETIRED') AND a.amc_status IN ('ACTIVE_AMC', 'ACTIVE'))::int AS active_amc_count,
       COUNT(*) FILTER (WHERE a.status::text NOT IN ('DISPOSED', 'RETIRED') AND a.amc_status IN ('EXPIRED_NO_AMC', 'EXPIRED'))::int AS expired_amc_count,
       COUNT(*) FILTER (
         WHERE a.status NOT IN ('DISPOSED', 'RETIRED')
           AND a.warranty_expiry_date IS NOT NULL
           AND a.warranty_expiry_date >= (NOW() AT TIME ZONE tenant_tz.tz)::date
           AND a.warranty_expiry_date <= (NOW() AT TIME ZONE tenant_tz.tz)::date + $3::int
       )::int AS warranty_expiring_soon_count,
       CASE WHEN COUNT(DISTINCT a.currency) FILTER (WHERE a.status::text NOT IN ('DISPOSED', 'RETIRED')) > 1 THEN '0'
            ELSE COALESCE(SUM(a.purchase_cost_minor) FILTER (WHERE a.status::text NOT IN ('DISPOSED', 'RETIRED')), 0)::text END AS total_purchase_cost_minor,
       CASE WHEN COUNT(DISTINCT a.currency) FILTER (WHERE a.status::text NOT IN ('DISPOSED', 'RETIRED')) > 1 THEN '0'
            ELSE COALESCE(SUM(a.current_book_value_minor) FILTER (WHERE a.status::text NOT IN ('DISPOSED', 'RETIRED')), 0)::text END AS total_book_value_minor,
       CASE WHEN COUNT(DISTINCT a.currency) FILTER (WHERE a.status::text NOT IN ('DISPOSED', 'RETIRED')) > 1 THEN 'MIXED'
            ELSE COALESCE(MAX(a.currency) FILTER (WHERE a.status::text NOT IN ('DISPOSED', 'RETIRED')), $4::text) END AS currency
     FROM public.admin_assets a
     CROSS JOIN tenant_tz
     WHERE a.library_id = $1::uuid AND a.deleted_at IS NULL${branchFilter}`,
    params,
  )) as AdminAssetKpisSqlRow[];
  return mapAdminAssetsKpisRowToDomain(rows[0]);
}

export async function getAdminAssetById(
  manager: EntityManager,
  libraryId: string,
  id: string,
  branchId?: string,
): Promise<AdminAssetDomain | null> {
  const rows = (await manager.query(BY_ID_SQL, [libraryId, id, branchId ?? null])) as AdminAssetSqlRow[];
  return rows[0] ? mapAdminAssetRowToDomain(rows[0]) : null;
}

export async function getAdminAssetByIdForUpdate(
  manager: EntityManager,
  libraryId: string,
  id: string,
  branchId?: string,
): Promise<AdminAssetDomain | null> {
  const rows = (await manager.query(BY_ID_FOR_UPDATE_SQL, [libraryId, id, branchId ?? null])) as AdminAssetSqlRow[];
  return rows[0] ? mapAdminAssetRowToDomain(rows[0]) : null;
}

export async function checkAssetBranchOwnership(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
    [branchId, libraryId],
  )) as Array<{ ok: number }>;
  return rows.length > 0;
}

export async function checkAssetCodeExists(
  manager: EntityManager,
  libraryId: string,
  assetCode: string,
): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT 1 AS ok FROM public.admin_assets WHERE library_id = $1::uuid AND LOWER(asset_code) = LOWER($2) AND deleted_at IS NULL LIMIT 1`,
    [libraryId, assetCode],
  )) as Array<{ ok: number }>;
  return rows.length > 0;
}

export async function getTenantTodayDate(manager: EntityManager, libraryId: string): Promise<string> {
  const rows = (await manager.query(
    `SELECT (NOW() AT TIME ZONE COALESCE(
       (SELECT NULLIF(BTRIM(timezone), '') FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1),
       $2::text
     ))::date::text AS today`,
    [libraryId, ADMIN_ASSETS_REGISTER_DEFAULT_TIMEZONE],
  )) as Array<{ today?: string }>;
  return rows[0]?.today?.slice(0, 10) ?? new Date().toISOString().slice(0, 10);
}
