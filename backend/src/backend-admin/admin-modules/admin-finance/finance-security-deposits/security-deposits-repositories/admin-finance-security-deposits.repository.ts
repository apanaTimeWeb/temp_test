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
   * [Scope: TENANT_DB] Lists security deposits for tenant/branch.
   */
  async listByLibraryId(manager: EntityManager, libraryId: string, branchId?: string): Promise<AdminFinanceSecurityDepositDomain[]> {
    const rows = (await manager.query(
      `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, member_id::text AS member_id,
              deposit_amount_minor::text AS deposit_amount_minor, deduction_amount_minor::text AS deduction_amount_minor,
              currency, deduction_reason, collected_by, collected_date::text AS collected_date,
              refunded_date::text AS refunded_date, seat_code, status, created_at
       FROM public.admin_security_deposits
       WHERE library_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid) AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 300`,
      [libraryId, branchId ?? null],
    )) as AdminSecurityDepositDbRow[];
    return rows.map((r) => this.mapper.toDomain(r));
  }

  /**
   * [Scope: TENANT_DB] Verifies member belongs to tenant & branch.
   */
  async memberExists(manager: EntityManager, libraryId: string, branchId: string, memberId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.admin_members WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL LIMIT 1`,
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
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, member_id::text AS member_id,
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
   * [Scope: TENANT_DB] Settles a held security deposit as REFUNDED or FORFEITED.
   */
  async settleDeposit(
    manager: EntityManager,
    libraryId: string,
    depositId: string,
    input: { status: string; deductionAmountMinor: number; deductionReason: string | null; refundedDate: string | null },
    branchId?: string,
  ): Promise<AdminFinanceSecurityDepositDomain | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_security_deposits
       SET status = $3,
           deduction_amount_minor = $4::bigint,
           deduction_reason = COALESCE($5, deduction_reason),
           refunded_date = COALESCE($6::date, CURRENT_DATE),
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($7::uuid IS NULL OR branch_id = $7::uuid) AND status = 'HELD' AND deleted_at IS NULL
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, member_id::text AS member_id,
                 deposit_amount_minor::text AS deposit_amount_minor, deduction_amount_minor::text AS deduction_amount_minor,
                 currency, deduction_reason, collected_by, collected_date::text AS collected_date,
                 refunded_date::text AS refunded_date, seat_code, status, created_at`,
      [libraryId, depositId, input.status, String(input.deductionAmountMinor), input.deductionReason, input.refundedDate, branchId ?? null],
    )) as AdminSecurityDepositDbRow[];
    if (!rows[0]) return null;
    const settled = rows[0];
    const totalMinor = BigInt(settled.deposit_amount_minor);
    if (totalMinor > 0n) {
      const journalId = randomUUID();
      const creditAccount = input.status === 'FORFEITED' ? 'DEPOSIT_FORFEIT_INCOME' : 'CASH_RECEIPTS';
      await manager.query(
        `INSERT INTO public.ledger_entries
          (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES
          ($1::uuid, $2::uuid, $3::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'DEBIT', $4::bigint, $5),
          ($6::uuid, $2::uuid, $3::uuid, $7, 'CREDIT', $4::bigint, $5)`,
        [randomUUID(), libraryId, journalId, totalMinor.toString(), settled.currency, randomUUID(), creditAccount],
      );
    }
    return this.mapper.toDomain(settled);
  }
}
