// RESPONSIBILITY: Parameterized SQL repository for manager security deposits (admin_security_deposits).
// FLOW: ManagerFinanceSecurityDepositsService -> ManagerFinanceSecurityDepositsRepository -> PostgreSQL (admin_security_deposits, admin_members, admin_refunds)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerFinanceSecurityDepositsConflictException,
  ManagerFinanceSecurityDepositsNotFoundException,
  ManagerFinanceSecurityDepositsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-exceptions/manager-finance-security-deposits.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinanceSecurityDepositDomain } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-domain/manager-finance-security-deposits.domain.js';
import type {
  DeductManagerSecurityDepositDto,
  ManagerSecurityDepositsQueryDto,
  RefundManagerSecurityDepositDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-dto/manager-finance-security-deposits.dto.js';

/**
 * [Scope: TENANT_DB] manager-finance-security-deposits.repository implementation.
 */
@Injectable()
export class ManagerFinanceSecurityDepositsRepository {
  private buildWhere(
    libraryId: string,
    query: ManagerSecurityDepositsQueryDto,
  ): { where: string; params: unknown[] } {
    const params: unknown[] = [libraryId];
    let where = `d.library_id = $1::uuid AND d.deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND d.branch_id = $${params.length}::uuid`;
    }
    if (query.status?.trim()) {
      const upperStatus = query.status.trim().toUpperCase();
      if (upperStatus === 'HELD') {
        where += ` AND d.status IN ('HELD', 'PARTIAL_DEDUCTED')`;
      } else {
        params.push(upperStatus);
        where += ` AND d.status = $${params.length}`;
      }
    }
    if (query.search?.trim()) {
      params.push(`%${query.search.trim()}%`);
      where += ` AND (m.name ILIKE $${params.length} OR m.member_code ILIKE $${params.length} OR COALESCE(d.seat_code, '') ILIKE $${params.length})`;
    }
    return { where, params };
  }

  async listDeposits(
    manager: EntityManager,
    libraryId: string,
    query: ManagerSecurityDepositsQueryDto,
  ): Promise<{ items: ManagerFinanceSecurityDepositDomain[]; total: number; page: number; limit: number }> {
    const { where, params } = this.buildWhere(libraryId, query);
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 100)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.admin_security_deposits d
         JOIN public.admin_members m
           ON m.id = d.member_id
          AND m.library_id = d.library_id
          AND m.deleted_at IS NULL
        WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;

    const rows = (await manager.query(
      `SELECT
        d.id, d.branch_id AS "branchId", d.member_id AS "memberId",
        m.member_code AS "smartId", m.name AS "studentName",
        d.deposit_amount_minor::int AS "depositAmountMinor",
        d.deduction_amount_minor::int AS "deductionAmountMinor",
        GREATEST(0, d.deposit_amount_minor - d.deduction_amount_minor)::int AS "refundableMinor",
        d.currency, d.collected_by AS "collectedBy", d.deduction_reason AS "deductionReason",
        d.collected_date::text AS "collectedDate",
        d.refunded_date::text AS "refundedDate",
        d.seat_code AS "seatCode", d.status
       FROM public.admin_security_deposits d
       JOIN public.admin_members m
         ON m.id = d.member_id
        AND m.library_id = d.library_id
        AND m.deleted_at IS NULL
      WHERE ${where}
      ORDER BY d.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as ManagerFinanceSecurityDepositDomain[];

    return { items: rows, total: countRows[0]?.total ?? 0, page, limit };
  }

  async listDepositsForExport(
    manager: EntityManager,
    libraryId: string,
    query: ManagerSecurityDepositsQueryDto,
  ): Promise<ManagerFinanceSecurityDepositDomain[]> {
    const { where, params } = this.buildWhere(libraryId, query);
    return (await manager.query(
      `SELECT
        d.id, d.branch_id AS "branchId", d.member_id AS "memberId",
        m.member_code AS "smartId", m.name AS "studentName",
        d.deposit_amount_minor::int AS "depositAmountMinor",
        d.deduction_amount_minor::int AS "deductionAmountMinor",
        GREATEST(0, d.deposit_amount_minor - d.deduction_amount_minor)::int AS "refundableMinor",
        d.currency, d.collected_by AS "collectedBy", d.deduction_reason AS "deductionReason",
        d.collected_date::text AS "collectedDate",
        d.refunded_date::text AS "refundedDate",
        d.seat_code AS "seatCode", d.status
       FROM public.admin_security_deposits d
       JOIN public.admin_members m
         ON m.id = d.member_id
        AND m.library_id = d.library_id
        AND m.deleted_at IS NULL
      WHERE ${where}
      ORDER BY d.created_at DESC
      LIMIT 5000`,
      params,
    )) as ManagerFinanceSecurityDepositDomain[];
  }

  private async getById(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<ManagerFinanceSecurityDepositDomain> {
    const rows = (await manager.query(
      `SELECT
        d.id, d.branch_id AS "branchId", d.member_id AS "memberId",
        m.member_code AS "smartId", m.name AS "studentName",
        d.deposit_amount_minor::int AS "depositAmountMinor",
        d.deduction_amount_minor::int AS "deductionAmountMinor",
        GREATEST(0, d.deposit_amount_minor - d.deduction_amount_minor)::int AS "refundableMinor",
        d.currency, d.collected_by AS "collectedBy", d.deduction_reason AS "deductionReason",
        d.collected_date::text AS "collectedDate",
        d.refunded_date::text AS "refundedDate",
        d.seat_code AS "seatCode", d.status
       FROM public.admin_security_deposits d
       JOIN public.admin_members m
         ON m.id = d.member_id
        AND m.library_id = d.library_id
        AND m.deleted_at IS NULL
      WHERE d.library_id = $1::uuid
        AND d.id = $2::uuid
        AND d.deleted_at IS NULL
      LIMIT 1`,
      [libraryId, id],
    )) as ManagerFinanceSecurityDepositDomain[];
    if (!rows[0]) throw new ManagerFinanceSecurityDepositsNotFoundException('Security deposit record not found');
    return rows[0];
  }

  async deductDeposit(
    manager: EntityManager,
    libraryId: string,
    id: string,
    dto: DeductManagerSecurityDepositDto,
  ): Promise<ManagerFinanceSecurityDepositDomain> {
    const rows = (await manager.query(
      `SELECT id, deposit_amount_minor::text, deduction_amount_minor::text, status
         FROM public.admin_security_deposits
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id],
    )) as Array<{ id: string; deposit_amount_minor: string; deduction_amount_minor: string; status: string }>;

    const dep = rows[0];
    if (!dep) throw new ManagerFinanceSecurityDepositsNotFoundException('Security deposit record not found');
    if (dep.status === 'REFUNDED' || dep.status === 'FORFEITED') {
      throw new ManagerFinanceSecurityDepositsConflictException(`Deposit is already ${dep.status}`);
    }

    const totalDeduction = Number(dep.deduction_amount_minor) + dto.deductionAmountMinor;
    const depositAmount = Number(dep.deposit_amount_minor);
    if (totalDeduction > depositAmount) {
      throw new ManagerFinanceSecurityDepositsValidationException('Deduction exceeds deposit amount');
    }

    const nextStatus = totalDeduction === depositAmount ? 'FORFEITED' : 'PARTIAL_DEDUCTED';
    await manager.query(
      `UPDATE public.admin_security_deposits
          SET deduction_amount_minor = $3::bigint,
              deduction_reason = $4,
              status = $5,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, id, totalDeduction, dto.reason.trim(), nextStatus],
    );

    return this.getById(manager, libraryId, id);
  }

  async refundDeposit(
    manager: EntityManager,
    libraryId: string,
    id: string,
    dto: RefundManagerSecurityDepositDto,
  ): Promise<ManagerFinanceSecurityDepositDomain> {
    const rows = (await manager.query(
      `SELECT id, branch_id, member_id, deposit_amount_minor::text, deduction_amount_minor::text, currency, status
         FROM public.admin_security_deposits
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id],
    )) as Array<{
      id: string;
      branch_id: string;
      member_id: string;
      deposit_amount_minor: string;
      deduction_amount_minor: string;
      currency: string;
      status: string;
    }>;

    const dep = rows[0];
    if (!dep) throw new ManagerFinanceSecurityDepositsNotFoundException('Security deposit record not found');
    if (dep.status === 'REFUNDED' || dep.status === 'FORFEITED') {
      throw new ManagerFinanceSecurityDepositsConflictException(`Deposit is already ${dep.status}`);
    }

    const today = new Date().toISOString().slice(0, 10);
    const refundable = Math.max(0, Number(dep.deposit_amount_minor) - Number(dep.deduction_amount_minor));

    await manager.query(
      `UPDATE public.admin_security_deposits
          SET status = 'REFUNDED',
              refunded_date = $3::date,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, id, today],
    );

    if (refundable > 0) {
      await manager.query(
        `INSERT INTO public.admin_refunds (
          id, library_id, branch_id, member_id, security_deposit_id,
          deposit_held_minor, deduction_amount_minor, refund_amount_minor,
          currency, payment_method, processed_date, reason, processed_by, status
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::bigint, $7::bigint, $8::bigint, $9, $10, $11::date, $12, 'Manager', 'PROCESSED')`,
        [
          randomUUID(),
          libraryId,
          dep.branch_id,
          dep.member_id,
          dep.id,
          Number(dep.deposit_amount_minor),
          Number(dep.deduction_amount_minor),
          refundable,
          dep.currency || 'INR',
          dto.mode?.trim() || 'CASH',
          today,
          dto.reason?.trim() || 'Security deposit refund',
        ],
      );
    }

    return this.getById(manager, libraryId, id);
  }
}
