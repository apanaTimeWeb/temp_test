// RESPONSIBILITY: Parameterized read, ownership check, and row-lock SQL queries for admin_security_deposits.
// FLOW: AdminFinanceSecurityDepositsRepository -> read.repository.ts -> PostgreSQL

import {
  escapeDepositLikePattern,
  mapDepositRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-mappers/admin-finance-security-deposits.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminFinanceSecurityDepositDomain,
  AdminFinanceSecurityDepositMemberOptionDomain,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-domain/admin-finance-security-deposits.domain.js';
import type {
  DepositListFilter,
  DepositMemberOptionSqlRow,
  DepositMemberOptionsFilter,
  DepositSqlRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-types/admin-finance-security-deposits.types.js';

const DEPOSIT_SELECT_COLS = `
  sd.id::text AS id, sd.library_id::text AS library_id, sd.branch_id::text AS branch_id,
  b.name AS branch_name, sd.member_id::text AS member_id,
  m.name AS student_name, m.member_code AS smart_id, m.phone AS student_phone,
  sd.deposit_amount_minor::text AS deposit_amount_minor,
  sd.deduction_amount_minor::text AS deduction_amount_minor,
  sd.currency, sd.mode, sd.deduction_reason,
  COALESCE(NULLIF(BTRIM(collector_u.display_name), ''), NULLIF(BTRIM(collector_u.email), ''), NULLIF(BTRIM(sd.collected_by), ''), 'Administrator') AS collected_by,
  sd.collected_date::text AS collected_date,
  sd.refunded_date::text AS refunded_date, sd.seat_code, sd.status::text AS status,
  (SELECT lp.lost_key_fee_minor::bigint::text
     FROM public.admin_locker_policies lp
    WHERE lp.library_id = sd.library_id
      AND (lp.branch_id = sd.branch_id OR lp.branch_id IS NULL)
      AND lp.deleted_at IS NULL
    ORDER BY (CASE WHEN lp.branch_id = sd.branch_id THEN 0 ELSE 1 END) ASC,
             lp.updated_at DESC, lp.id DESC
    LIMIT 1) AS lost_key_fee_minor,
  sd.created_at`;

const DEPOSIT_FROM_JOINS = `
  FROM public.admin_security_deposits sd
  LEFT JOIN public.admin_members m
    ON m.id = sd.member_id AND m.library_id = sd.library_id AND m.deleted_at IS NULL
  LEFT JOIN public.branches b
    ON b.id = sd.branch_id AND b.library_id = sd.library_id AND b.deleted_at IS NULL
  LEFT JOIN public.users collector_u
    ON collector_u.id::text = sd.collected_by AND collector_u.deleted_at IS NULL`;

export async function queryDepositsList(
  manager: EntityManager,
  filter: DepositListFilter,
): Promise<{ items: AdminFinanceSecurityDepositDomain[]; total: number }> {
  const params: unknown[] = [filter.libraryId];
  let whereSql = ` WHERE sd.library_id = $1::uuid AND sd.deleted_at IS NULL`;
  if (filter.branchId) {
    params.push(filter.branchId);
    whereSql += ` AND sd.branch_id = $${params.length}::uuid`;
  }
  if (filter.status) {
    params.push(filter.status);
    whereSql += ` AND sd.status = $${params.length}::public.admin_security_deposits_status_enum`;
  }
  if (filter.dateFrom) {
    params.push(filter.dateFrom);
    whereSql += ` AND sd.collected_date >= $${params.length}::date`;
  }
  if (filter.dateTo) {
    params.push(filter.dateTo);
    whereSql += ` AND sd.collected_date <= $${params.length}::date`;
  }
  if (filter.search) {
    params.push(`%${escapeDepositLikePattern(filter.search)}%`);
    const idx = params.length;
    whereSql += ` AND (COALESCE(m.name, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(m.member_code, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(m.phone, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(b.name, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(collector_u.display_name, '') ILIKE $${idx} ESCAPE '\\' OR sd.collected_by ILIKE $${idx} ESCAPE '\\' OR COALESCE(sd.seat_code, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(sd.deduction_reason, '') ILIKE $${idx} ESCAPE '\\')`;
  }

  const countRows = (await manager.query(
    `SELECT COUNT(*)::text AS total ${DEPOSIT_FROM_JOINS}${whereSql}`,
    params,
  )) as Array<{ total: string }>;
  const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

  const safeLimit = Math.min(Math.max(1, Math.trunc(filter.limit)), 100);
  const offset = (Math.max(1, Math.trunc(filter.page)) - 1) * safeLimit;
  const dataParams = [...params, safeLimit, offset];
  const limitIdx = dataParams.length - 1;
  const offsetIdx = dataParams.length;

  const rows = (await manager.query(
    `SELECT ${DEPOSIT_SELECT_COLS} ${DEPOSIT_FROM_JOINS}${whereSql}
     ORDER BY sd.created_at DESC, sd.id DESC
     LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    dataParams,
  )) as DepositSqlRow[];
  return { items: rows.map(mapDepositRow), total };
}

export async function checkMemberInBranch(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT m.id::text AS id
       FROM public.admin_members m
       JOIN public.branches b
         ON b.id = m.branch_id AND b.library_id = m.library_id AND b.deleted_at IS NULL
      WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid AND m.id = $3::uuid AND m.deleted_at IS NULL
      LIMIT 1`,
    [libraryId, branchId, memberId],
  )) as Array<{ id: string }>;
  return Boolean(rows[0]);
}

export async function findActiveHeldDeposit(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
): Promise<{ id: string } | null> {
  const rows = (await manager.query(
    `SELECT id::text AS id
       FROM public.admin_security_deposits
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
        AND status = 'HELD'::public.admin_security_deposits_status_enum AND deleted_at IS NULL
      LIMIT 1 FOR UPDATE`,
    [libraryId, branchId, memberId],
  )) as Array<{ id: string }>;
  return rows[0] ?? null;
}

export async function lockDepositForUpdate(
  manager: EntityManager,
  libraryId: string,
  depositId: string,
  branchId?: string,
): Promise<DepositSqlRow | null> {
  const rows = (await manager.query(
    `SELECT sd.id::text AS id, sd.library_id::text AS library_id, sd.branch_id::text AS branch_id,
            sd.member_id::text AS member_id, sd.deposit_amount_minor::text AS deposit_amount_minor,
            sd.deduction_amount_minor::text AS deduction_amount_minor, sd.currency,
            sd.mode, sd.deduction_reason, sd.collected_by, sd.collected_date::text AS collected_date, sd.refunded_date::text AS refunded_date,
            sd.seat_code, sd.status::text AS status, sd.created_at
       FROM public.admin_security_deposits sd
      WHERE sd.library_id = $1::uuid
        AND sd.id = $2::uuid
        AND ($3::uuid IS NULL OR sd.branch_id = $3::uuid)
        AND sd.deleted_at IS NULL
      FOR UPDATE OF sd`,
    [libraryId, depositId, branchId ?? null],
  )) as DepositSqlRow[];
  return rows[0] ?? null;
}

export async function findActorDisplayNameById(
  manager: EntityManager,
  actorId: string,
): Promise<string> {
  const rows = (await manager.query(
    `SELECT COALESCE(NULLIF(BTRIM(display_name), ''), NULLIF(BTRIM(email), ''), 'Administrator') AS display_name
       FROM public.users
      WHERE id = $1::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [actorId],
  )) as Array<{ display_name?: string }>;
  return String(rows[0]?.display_name ?? '').trim() || 'Administrator';
}

export async function queryDepositMemberOptions(
  manager: EntityManager,
  filter: DepositMemberOptionsFilter,
): Promise<AdminFinanceSecurityDepositMemberOptionDomain[]> {
  const params: unknown[] = [filter.libraryId];
  let whereSql = `WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL`;
  if (filter.branchId) {
    params.push(filter.branchId);
    whereSql += ` AND m.branch_id = $${params.length}::uuid`;
  }
  if (filter.search) {
    params.push(`%${escapeDepositLikePattern(filter.search)}%`);
    const idx = params.length;
    whereSql += ` AND (COALESCE(m.name, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(m.member_code, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(m.phone, '') ILIKE $${idx} ESCAPE '\\')`;
  }
  const safeLimit = Math.min(Math.max(1, Math.trunc(filter.limit)), 50);
  params.push(safeLimit);
  const limitIdx = params.length;
  const rows = (await manager.query(
    `SELECT m.id::text AS id, m.branch_id::text AS branch_id, m.name, m.member_code, m.status::text AS status
       FROM public.admin_members m
       JOIN public.branches b
         ON b.id = m.branch_id AND b.library_id = m.library_id AND b.deleted_at IS NULL
      ${whereSql}
      ORDER BY (CASE WHEN m.status = 'ACTIVE'::public.admin_members_status_enum THEN 0 ELSE 1 END) ASC,
               m.name ASC, m.id ASC
      LIMIT $${limitIdx}`,
    params,
  )) as DepositMemberOptionSqlRow[];
  return rows.map((r) => ({
    id: r.id,
    branchId: r.branch_id,
    name: r.name,
    memberCode: r.member_code ?? null,
    status: r.status,
  }));
}

/** Resolves effective member currency, falling back to tenant dominant payment currency or default (FIN-13). */
export async function queryMemberEffectiveCurrency(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
  defaultCurrency: string,
): Promise<string> {
  const memCurRows = (await manager.query(
    `SELECT COALESCE(NULLIF(BTRIM(currency), ''), (SELECT p.currency FROM public.admin_payments p WHERE p.library_id = $1::uuid AND p.deleted_at IS NULL AND p.status::text IN ('PAID', 'COMPLETED') GROUP BY p.currency ORDER BY COUNT(*) DESC, p.currency ASC LIMIT 1), $4::text) AS currency
       FROM public.admin_members WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId, memberId, defaultCurrency],
  )) as Array<{ currency?: string | null }>;
  return (memCurRows?.[0]?.currency ?? defaultCurrency).trim().toUpperCase() || defaultCurrency;
}
