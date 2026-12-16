// RESPONSIBILITY: Parameterized SQL repository for manager payment promises (manager_payment_promises + trust score sync).
// FLOW: ManagerFinancePaymentPromisesService -> ManagerFinancePaymentPromisesRepository -> PostgreSQL (manager_payment_promises, admin_members, admin_payments)

import { randomUUID } from 'node:crypto';

import { ConflictException, Injectable } from '@nestjs/common';

import { ManagerFinancePaymentPromisesNotFoundException } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-exceptions/manager-finance-payment-promises.exceptions.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerFinancePaymentPromiseCandidateDomain,
  ManagerFinancePaymentPromiseDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-domain/manager-finance-payment-promises.domain.js';
import type {
  CreateManagerPaymentPromiseDto,
  ManagerPaymentPromisesQueryDto,
  UpdateManagerPaymentPromiseDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-dto/manager-finance-payment-promises.dto.js';

/**
 * [Scope: TENANT_DB] manager-finance-payment-promises.repository implementation.
 */
@Injectable()
export class ManagerFinancePaymentPromisesRepository {
  private buildWhere(
    libraryId: string,
    query: ManagerPaymentPromisesQueryDto,
  ): { where: string; params: unknown[] } {
    const params: unknown[] = [libraryId];
    let where = `p.library_id = $1::uuid AND p.deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND p.branch_id = $${params.length}::uuid`;
    }
    if (query.status?.trim()) {
      const upperStatus = query.status.trim().toUpperCase();
      if (upperStatus === 'OVERDUE') {
        where += ` AND ((p.status = 'PENDING' AND p.expected_date < CURRENT_DATE) OR p.status = 'OVERDUE')`;
      } else {
        params.push(upperStatus);
        where += ` AND p.status = $${params.length}`;
      }
    }
    if (query.search?.trim()) {
      params.push(`%${query.search.trim()}%`);
      where += ` AND (m.name ILIKE $${params.length} OR m.member_code ILIKE $${params.length})`;
    }
    return { where, params };
  }

  async listPromises(
    manager: EntityManager,
    libraryId: string,
    query: ManagerPaymentPromisesQueryDto,
  ): Promise<{ items: ManagerFinancePaymentPromiseDomain[]; total: number; page: number; limit: number }> {
    const { where, params } = this.buildWhere(libraryId, query);
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 100)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.manager_payment_promises p
         JOIN public.admin_members m
           ON m.id = p.member_id
          AND m.library_id = p.library_id
          AND m.deleted_at IS NULL
        WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;

    const rows = (await manager.query(
      `SELECT
        p.id, p.branch_id AS "branchId", p.member_id AS "memberId",
        m.member_code AS "smartId", m.name AS "studentName", m.phone,
        p.promised_amount_minor::int AS "promisedAmountMinor",
        p.currency, p.expected_date::text AS "expectedDate",
        (p.expected_date - CURRENT_DATE)::int AS "daysUntilDue",
        p.times_changed AS "timesChanged",
        CASE WHEN p.status = 'PENDING' AND p.expected_date < CURRENT_DATE THEN 'OVERDUE' ELSE p.status END AS status,
        p.fulfilled_date::text AS "fulfilledDate", p.notes
       FROM public.manager_payment_promises p
       JOIN public.admin_members m
         ON m.id = p.member_id
        AND m.library_id = p.library_id
        AND m.deleted_at IS NULL
      WHERE ${where}
      ORDER BY p.expected_date ASC, p.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as ManagerFinancePaymentPromiseDomain[];

    return { items: rows, total: countRows[0]?.total ?? 0, page, limit };
  }

  async listMemberCandidates(
    manager: EntityManager,
    libraryId: string,
  ): Promise<ManagerFinancePaymentPromiseCandidateDomain[]> {
    return (await manager.query(
      `SELECT
        m.id,
        m.member_code AS "smartId",
        m.name,
        m.phone,
        COALESCE(s.seat_code, 'Unassigned') AS seat,
        COALESCE(m.status, 'ACTIVE') AS status,
        COALESCE(m.due_fee_minor, 0)::int AS "dueFeeMinor"
       FROM public.admin_members m
       LEFT JOIN public.admin_seats s
         ON s.id = m.seat_id
        AND s.library_id = m.library_id
        AND s.deleted_at IS NULL
      WHERE m.library_id = $1::uuid
        AND m.deleted_at IS NULL
      ORDER BY COALESCE(m.due_fee_minor, 0) DESC, m.name ASC
      LIMIT 100`,
      [libraryId],
    )) as ManagerFinancePaymentPromiseCandidateDomain[];
  }

  async listPromisesForExport(
    manager: EntityManager,
    libraryId: string,
    query: ManagerPaymentPromisesQueryDto,
  ): Promise<ManagerFinancePaymentPromiseDomain[]> {
    const { where, params } = this.buildWhere(libraryId, query);
    return (await manager.query(
      `SELECT
        p.id, p.branch_id AS "branchId", p.member_id AS "memberId",
        m.member_code AS "smartId", m.name AS "studentName", m.phone,
        p.promised_amount_minor::int AS "promisedAmountMinor",
        p.currency, p.expected_date::text AS "expectedDate",
        (p.expected_date - CURRENT_DATE)::int AS "daysUntilDue",
        p.times_changed AS "timesChanged",
        CASE WHEN p.status = 'PENDING' AND p.expected_date < CURRENT_DATE THEN 'OVERDUE' ELSE p.status END AS status,
        p.fulfilled_date::text AS "fulfilledDate", p.notes
       FROM public.manager_payment_promises p
       JOIN public.admin_members m
         ON m.id = p.member_id
        AND m.library_id = p.library_id
        AND m.deleted_at IS NULL
      WHERE ${where}
      ORDER BY p.expected_date ASC, p.created_at DESC
      LIMIT 5000`,
      params,
    )) as ManagerFinancePaymentPromiseDomain[];
  }

  private async getById(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<ManagerFinancePaymentPromiseDomain> {
    const rows = (await manager.query(
      `SELECT
        p.id, p.branch_id AS "branchId", p.member_id AS "memberId",
        m.member_code AS "smartId", m.name AS "studentName", m.phone,
        p.promised_amount_minor::int AS "promisedAmountMinor",
        p.currency, p.expected_date::text AS "expectedDate",
        (p.expected_date - CURRENT_DATE)::int AS "daysUntilDue",
        p.times_changed AS "timesChanged",
        CASE WHEN p.status = 'PENDING' AND p.expected_date < CURRENT_DATE THEN 'OVERDUE' ELSE p.status END AS status,
        p.fulfilled_date::text AS "fulfilledDate", p.notes
       FROM public.manager_payment_promises p
       JOIN public.admin_members m
         ON m.id = p.member_id
        AND m.library_id = p.library_id
        AND m.deleted_at IS NULL
      WHERE p.library_id = $1::uuid
        AND p.id = $2::uuid
        AND p.deleted_at IS NULL
      LIMIT 1`,
      [libraryId, id],
    )) as ManagerFinancePaymentPromiseDomain[];
    if (!rows[0]) throw new ManagerFinancePaymentPromisesNotFoundException('Payment promise not found');
    return rows[0];
  }

  async createPromise(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerPaymentPromiseDto,
  ): Promise<ManagerFinancePaymentPromiseDomain> {
    const memberRows = (await manager.query(
      `SELECT id, branch_id, currency FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, dto.memberId],
    )) as Array<{ id: string; branch_id: string; currency: string }>;

    const member = memberRows[0];
    if (!member) throw new ManagerFinancePaymentPromisesNotFoundException('Member not found');

    const id = randomUUID();
    await manager.query(
      `INSERT INTO public.manager_payment_promises (
        id, library_id, branch_id, member_id, promised_amount_minor, currency, expected_date, times_changed, status, notes
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, $6, $7::date, 0, 'PENDING', $8)`,
      [
        id,
        libraryId,
        member.branch_id,
        member.id,
        dto.promisedAmountMinor,
        member.currency || 'INR',
        dto.expectedDate.slice(0, 10),
        dto.notes?.trim() ?? null,
      ],
    );

    return this.getById(manager, libraryId, id);
  }

  async updatePromise(
    manager: EntityManager,
    libraryId: string,
    id: string,
    dto: UpdateManagerPaymentPromiseDto,
  ): Promise<ManagerFinancePaymentPromiseDomain> {
    const existing = (await manager.query(
      `SELECT id, expected_date::text FROM public.manager_payment_promises
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id],
    )) as Array<{ id: string; expected_date: string }>;

    if (!existing[0]) throw new ManagerFinancePaymentPromisesNotFoundException('Payment promise not found');

    const dateChanged = dto.expectedDate && dto.expectedDate.slice(0, 10) !== existing[0].expected_date;
    await manager.query(
      `UPDATE public.manager_payment_promises
          SET expected_date = COALESCE($3::date, expected_date),
              promised_amount_minor = COALESCE($4::bigint, promised_amount_minor),
              notes = COALESCE($5, notes),
              times_changed = times_changed + $6,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [
        libraryId,
        id,
        dto.expectedDate ? dto.expectedDate.slice(0, 10) : null,
        dto.promisedAmountMinor ?? null,
        dto.notes?.trim() ?? null,
        dateChanged ? 1 : 0,
      ],
    );

    return this.getById(manager, libraryId, id);
  }

  async markPaid(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<ManagerFinancePaymentPromiseDomain> {
    const existing = (await manager.query(
      `SELECT id, branch_id, member_id, promised_amount_minor::text, currency, status
         FROM public.manager_payment_promises
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id],
    )) as Array<{
      id: string;
      branch_id: string;
      member_id: string;
      promised_amount_minor: string;
      currency: string;
      status: string;
    }>;

    const promise = existing[0];
    if (!promise) throw new ManagerFinancePaymentPromisesNotFoundException('Payment promise not found');
    if (promise.status === 'FULFILLED') {
      throw new ConflictException('PAYMENT_PROMISE.ALREADY_FULFILLED');
    }

    const today = new Date().toISOString().slice(0, 10);
    await manager.query(
      `UPDATE public.manager_payment_promises
          SET status = 'FULFILLED', fulfilled_date = $3::date, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, id, today],
    );

    await manager.query(
      `INSERT INTO public.admin_payments (
        id, library_id, branch_id, receipt_number, member_id, payment_date, amount_minor,
        late_fee_minor, currency, mode, status, remark
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::date, $7::bigint, 0, $8, 'CASH', 'PAID', 'Payment promise fulfilled')`,
      [
        randomUUID(),
        libraryId,
        promise.branch_id,
        `RCP-PTP-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`,
        promise.member_id,
        today,
        Number(promise.promised_amount_minor),
        promise.currency || 'INR',
      ],
    );

    await manager.query(
      `UPDATE public.admin_members
          SET total_paid_minor = COALESCE(total_paid_minor, 0) + $3::bigint,
              due_fee_minor = GREATEST(0, COALESCE(due_fee_minor, 0) - $3::bigint),
              fee_status = CASE WHEN GREATEST(0, COALESCE(due_fee_minor, 0) - $3::bigint) = 0 THEN 'PAID' ELSE 'DUE' END,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, promise.member_id, Number(promise.promised_amount_minor)],
    );

    return this.getById(manager, libraryId, id);
  }
}
