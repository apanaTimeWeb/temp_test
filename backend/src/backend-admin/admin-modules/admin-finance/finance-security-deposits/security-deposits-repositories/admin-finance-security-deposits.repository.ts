// RESPONSIBILITY: Repository for TENANT_DB admin_security_deposits (Rule 7).
// FLOW: AdminFinanceSecurityDepositsService -> AdminFinanceSecurityDepositsRepository -> PostgreSQL (admin_security_deposits, admin_members, ledger_entries)

import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminFinanceSecurityDepositsMapper,
  type AdminSecurityDepositDbRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-mappers/admin-finance-security-deposits.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminFinanceSecurityDepositDomain } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-domain/admin-finance-security-deposits.domain.js';

@Injectable()
export class AdminFinanceSecurityDepositsRepository {
  constructor(private readonly mapper: AdminFinanceSecurityDepositsMapper) {}

  /**
   * [Scope: TENANT_DB] Lists security deposits for tenant/branch with pagination and filters.
   */
  async listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    status?: string,
    page = 1,
    limit = 25,
    search?: string,
    dateFrom?: string,
    dateTo?: string,
  ): Promise<{ items: AdminFinanceSecurityDepositDomain[]; total: number }> {
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE sd.library_id = $1::uuid AND sd.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      whereSql += ` AND sd.branch_id = $${params.length}::uuid`;
    }
    if (status) {
      params.push(status);
      whereSql += ` AND sd.status = $${params.length}`;
    }
    if (dateFrom) {
      params.push(dateFrom);
      whereSql += ` AND sd.collected_date >= $${params.length}::date`;
    }
    if (dateTo) {
      params.push(dateTo);
      whereSql += ` AND sd.collected_date <= $${params.length}::date`;
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      whereSql += ` AND (COALESCE(m.name, '') ILIKE $${idx} OR COALESCE(m.member_code, '') ILIKE $${idx} OR COALESCE(m.phone, '') ILIKE $${idx} OR COALESCE(b.name, '') ILIKE $${idx} OR sd.collected_by ILIKE $${idx} OR COALESCE(sd.seat_code, '') ILIKE $${idx} OR COALESCE(sd.deduction_reason, '') ILIKE $${idx})`;
    }

    const fromSql =
      ` FROM public.admin_security_deposits sd` +
      ` LEFT JOIN public.admin_members m ON m.id = sd.member_id AND m.library_id = sd.library_id AND m.deleted_at IS NULL` +
      ` LEFT JOIN public.branches b ON b.id = sd.branch_id AND b.deleted_at IS NULL`;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::text AS total${fromSql}${whereSql}`,
      params,
    )) as Array<{ total: string }>;
    const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
    const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
    const dataParams = [...params, safeLimit, offset];
    const limitIdx = dataParams.length - 1;
    const offsetIdx = dataParams.length;

    const rows = (await manager.query(
      `SELECT sd.id::text AS id, sd.library_id::text AS library_id, sd.branch_id::text AS branch_id,
              b.name AS branch_name, sd.member_id::text AS member_id,
              m.name AS student_name, m.member_code AS smart_id, m.phone AS student_phone,
              sd.deposit_amount_minor::text AS deposit_amount_minor, sd.deduction_amount_minor::text AS deduction_amount_minor,
              sd.currency, sd.deduction_reason, sd.collected_by, sd.collected_date::text AS collected_date,
              sd.refunded_date::text AS refunded_date, sd.seat_code, sd.status, sd.created_at${fromSql}${whereSql}
       ORDER BY sd.created_at DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      dataParams,
    )) as AdminSecurityDepositDbRow[];
    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
  }

  /**
   * [Scope: TENANT_DB] Verifies member & branch belong to tenant.
   */
  async memberExists(manager: EntityManager, libraryId: string, branchId: string, memberId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT m.id::text AS id
       FROM public.admin_members m
       JOIN public.branches b ON b.id = m.branch_id AND b.deleted_at IS NULL
       WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid AND m.id = $3::uuid AND m.deleted_at IS NULL
       LIMIT 1`,
      [libraryId, branchId, memberId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Collects a security deposit.
   */
  async createDeposit(
    manager: EntityManager,
    input: { libraryId: string; branchId: string; memberId: string; depositAmountMinor: number; currency: string; collectedBy: string; collectedDate: string; seatCode: string | null },
  ): Promise<AdminFinanceSecurityDepositDomain> {
    const rows = (await manager.query(
      `INSERT INTO public.admin_security_deposits
        (id, library_id, branch_id, member_id, deposit_amount_minor, deduction_amount_minor, currency, collected_by, collected_date, seat_code, status, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, 0, $6, $7, $8::date, $9, 'HELD', 0)
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                 (SELECT b.name FROM public.branches b WHERE b.id = branch_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
                 member_id::text AS member_id,
                 (SELECT m.name FROM public.admin_members m WHERE m.id = member_id AND m.library_id = library_id AND m.deleted_at IS NULL LIMIT 1) AS student_name,
                 (SELECT m.member_code FROM public.admin_members m WHERE m.id = member_id AND m.library_id = library_id AND m.deleted_at IS NULL LIMIT 1) AS smart_id,
                 (SELECT m.phone FROM public.admin_members m WHERE m.id = member_id AND m.library_id = library_id AND m.deleted_at IS NULL LIMIT 1) AS student_phone,
                 deposit_amount_minor::text AS deposit_amount_minor, deduction_amount_minor::text AS deduction_amount_minor,
                 currency, deduction_reason, collected_by, collected_date::text AS collected_date,
                 refunded_date::text AS refunded_date, seat_code, status, created_at`,
      [randomUUID(), input.libraryId, input.branchId, input.memberId, String(input.depositAmountMinor), input.currency, input.collectedBy, input.collectedDate, input.seatCode],
    )) as AdminSecurityDepositDbRow[];
    if (!rows[0]) throw new InternalServerErrorException('DEPOSIT_INSERT_EMPTY_RESULT');
    if (BigInt(input.depositAmountMinor) > 0n) {
      const journalId = randomUUID();
      await manager.query(
        `INSERT INTO public.ledger_entries
          (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES
          ($1::uuid, $2::uuid, $3::uuid, 'CASH_RECEIPTS', 'DEBIT', $4::bigint, $5),
          ($6::uuid, $2::uuid, $3::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'CREDIT', $4::bigint, $5)`,
        [randomUUID(), input.libraryId, journalId, String(input.depositAmountMinor), input.currency, randomUUID()],
      );
    }
    return this.mapper.toDomain(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Records a partial deduction while HELD, or settles a deposit as REFUNDED or FORFEITED.
   */
  async settleDeposit(
    manager: EntityManager,
    libraryId: string,
    depositId: string,
    input: { status: string; deductionAmountMinor: number; deductionReason: string | null; refundedDate: string | null },
    branchId?: string,
  ): Promise<AdminFinanceSecurityDepositDomain | null> {
    const isFinalSettlement = input.status === 'REFUNDED' || input.status === 'FORFEITED';
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_security_deposits
       SET status = $3,
           deduction_amount_minor = $4::bigint,
           deduction_reason = COALESCE($5, deduction_reason),
           refunded_date = CASE WHEN $8 THEN COALESCE($6::date, CURRENT_DATE) ELSE refunded_date END,
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid
         AND ($7::uuid IS NULL OR branch_id = $7::uuid)
         AND status = 'HELD' AND deleted_at IS NULL
         AND $4::bigint <= deposit_amount_minor
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                 (SELECT b.name FROM public.branches b WHERE b.id = branch_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
                 member_id::text AS member_id,
                 (SELECT m.name FROM public.admin_members m WHERE m.id = member_id AND m.library_id = library_id AND m.deleted_at IS NULL LIMIT 1) AS student_name,
                 (SELECT m.member_code FROM public.admin_members m WHERE m.id = member_id AND m.library_id = library_id AND m.deleted_at IS NULL LIMIT 1) AS smart_id,
                 (SELECT m.phone FROM public.admin_members m WHERE m.id = member_id AND m.library_id = library_id AND m.deleted_at IS NULL LIMIT 1) AS student_phone,
                 deposit_amount_minor::text AS deposit_amount_minor, deduction_amount_minor::text AS deduction_amount_minor,
                 currency, deduction_reason, collected_by, collected_date::text AS collected_date,
                 refunded_date::text AS refunded_date, seat_code, status, created_at`,
      [libraryId, depositId, input.status, String(input.deductionAmountMinor), input.deductionReason, input.refundedDate, branchId ?? null, isFinalSettlement],
    )) as AdminSecurityDepositDbRow[];
    if (!rows[0]) return null;
    const settled = rows[0];
    const totalMinor = BigInt(settled.deposit_amount_minor);
    const deductionMinor = BigInt(settled.deduction_amount_minor);
    if (isFinalSettlement && totalMinor > 0n) {
      const journalId = randomUUID();
      await manager.query(
        `INSERT INTO public.ledger_entries
          (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $3::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'DEBIT', $4::bigint, $5)`,
        [randomUUID(), libraryId, journalId, totalMinor.toString(), settled.currency],
      );
      if (input.status === 'FORFEITED') {
        await manager.query(
          `INSERT INTO public.ledger_entries
            (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
           VALUES ($1::uuid, $2::uuid, $3::uuid, 'DEPOSIT_FORFEIT_INCOME', 'CREDIT', $4::bigint, $5)`,
          [randomUUID(), libraryId, journalId, totalMinor.toString(), settled.currency],
        );
      } else {
        const netRefundMinor = totalMinor > deductionMinor ? totalMinor - deductionMinor : 0n;
        if (netRefundMinor > 0n) {
          await manager.query(
            `INSERT INTO public.ledger_entries
              (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
             VALUES ($1::uuid, $2::uuid, $3::uuid, 'CASH_RECEIPTS', 'CREDIT', $4::bigint, $5)`,
            [randomUUID(), libraryId, journalId, netRefundMinor.toString(), settled.currency],
          );
        }
        if (deductionMinor > 0n) {
          await manager.query(
            `INSERT INTO public.ledger_entries
              (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
             VALUES ($1::uuid, $2::uuid, $3::uuid, 'DEPOSIT_FORFEIT_INCOME', 'CREDIT', $4::bigint, $5)`,
            [randomUUID(), libraryId, journalId, deductionMinor.toString(), settled.currency],
          );
        }
      }
    }
    return this.mapper.toDomain(settled);
  }
}
