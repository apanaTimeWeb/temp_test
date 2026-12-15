// RESPONSIBILITY: Parameterized SQL repository for manager fines (manager_fines + admin_payments).
// FLOW: ManagerFinanceFinesPaymentsService -> ManagerFinanceFinesPaymentsRepository -> PostgreSQL (manager_fines, admin_members, admin_payments)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerFinanceFinesPaymentsConflictException,
  ManagerFinanceFinesPaymentsNotFoundException,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-exceptions/manager-finance-fines-payments.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinanceFineDomain } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-domain/manager-finance-fines-payments.domain.js';
import type {
  CollectManagerFineDto,
  ManagerFinesPaymentsQueryDto,
  WaiveManagerFineDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-dto/manager-finance-fines-payments.dto.js';

/**
 * [Scope: TENANT_DB] manager-finance-fines-payments.repository implementation.
 */
@Injectable()
export class ManagerFinanceFinesPaymentsRepository {
  async listFines(
    manager: EntityManager,
    libraryId: string,
    query: ManagerFinesPaymentsQueryDto,
  ): Promise<ManagerFinanceFineDomain[]> {
    const params: unknown[] = [libraryId];
    let where = `f.library_id = $1::uuid AND f.deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND f.branch_id = $${params.length}::uuid`;
    }
    if (query.status?.trim()) {
      params.push(query.status.trim().toUpperCase());
      where += ` AND f.status = $${params.length}`;
    }
    if (query.search?.trim()) {
      params.push(`%${query.search.trim()}%`);
      where += ` AND (m.name ILIKE $${params.length} OR m.member_code ILIKE $${params.length} OR COALESCE(p.receipt_number, '') ILIKE $${params.length})`;
    }

    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 100));
    const offset = (page - 1) * limit;
    params.push(limit, offset);

    const rows = (await manager.query(
      `SELECT
        f.id, f.branch_id AS "branchId", f.member_id AS "memberId",
        m.member_code AS "smartId", m.name AS "studentName",
        m.phone, m.email, pl.name AS "planName",
        f.payment_id AS "paymentId",
        p.receipt_number AS "receiptNumber",
        p.txn_id AS "txnId",
        p.mode AS "paymentMode",
        p.received_by AS "collectedBy",
        f.fine_type AS "fineType",
        f.amount_minor::int AS "amountMinor", f.waived_minor::int AS "waivedMinor",
        f.currency, f.days_overdue AS "daysOverdue",
        f.due_date::text AS "dueDate", f.waive_reason AS "waiveReason",
        f.status, f.paid_at::text AS "paidAt"
       FROM public.manager_fines f
       JOIN public.admin_members m ON m.id = f.member_id AND m.library_id = f.library_id AND m.deleted_at IS NULL
       LEFT JOIN public.admin_membership_plans pl ON pl.id = m.plan_id AND pl.library_id = f.library_id AND pl.deleted_at IS NULL
       LEFT JOIN public.admin_payments p ON p.id = f.payment_id AND p.library_id = f.library_id
      WHERE ${where}
      ORDER BY f.created_at DESC
      LIMIT $${params.length - 1}::int OFFSET $${params.length}::int`,
      params,
    )) as ManagerFinanceFineDomain[];

    return rows;
  }

  private async getFineById(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<ManagerFinanceFineDomain> {
    const rows = (await manager.query(
      `SELECT
        f.id, f.branch_id AS "branchId", f.member_id AS "memberId",
        m.member_code AS "smartId", m.name AS "studentName",
        m.phone, m.email, pl.name AS "planName",
        f.payment_id AS "paymentId",
        p.receipt_number AS "receiptNumber",
        p.txn_id AS "txnId",
        p.mode AS "paymentMode",
        p.received_by AS "collectedBy",
        f.fine_type AS "fineType",
        f.amount_minor::int AS "amountMinor", f.waived_minor::int AS "waivedMinor",
        f.currency, f.days_overdue AS "daysOverdue",
        f.due_date::text AS "dueDate", f.waive_reason AS "waiveReason",
        f.status, f.paid_at::text AS "paidAt"
       FROM public.manager_fines f
       JOIN public.admin_members m ON m.id = f.member_id AND m.library_id = f.library_id AND m.deleted_at IS NULL
       LEFT JOIN public.admin_membership_plans pl ON pl.id = m.plan_id AND pl.library_id = f.library_id AND pl.deleted_at IS NULL
       LEFT JOIN public.admin_payments p ON p.id = f.payment_id AND p.library_id = f.library_id
      WHERE f.library_id = $1::uuid AND f.id = $2::uuid AND f.deleted_at IS NULL`,
      [libraryId, id],
    )) as ManagerFinanceFineDomain[];
    const found = rows[0];
    if (!found) throw new ManagerFinanceFinesPaymentsNotFoundException('Fine record not found');
    return found;
  }

  async waiveFine(
    manager: EntityManager,
    libraryId: string,
    fineId: string,
    dto: WaiveManagerFineDto,
  ): Promise<ManagerFinanceFineDomain> {
    const rows = (await manager.query(
      `SELECT id, amount_minor::text, status FROM public.manager_fines
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, fineId],
    )) as Array<{ id: string; amount_minor: string; status: string }>;

    const fine = rows[0];
    if (!fine) throw new ManagerFinanceFinesPaymentsNotFoundException('Fine record not found');
    if (fine.status === 'PAID' || fine.status === 'WAIVED') {
      throw new ManagerFinanceFinesPaymentsConflictException(`Fine is already ${fine.status}`);
    }

    const fineAmount = Number(fine.amount_minor);
    const waiveAmt = Math.min(fineAmount, dto.waiveAmountMinor ?? fineAmount);
    const newStatus = waiveAmt >= fineAmount ? 'WAIVED' : 'PARTIAL';

    await manager.query(
      `UPDATE public.manager_fines
          SET waived_minor = $3::bigint,
              waive_reason = $4,
              status = $5,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, fineId, waiveAmt, dto.reason.trim(), newStatus],
    );

    return this.getFineById(manager, libraryId, fineId);
  }

  async collectFine(
    manager: EntityManager,
    libraryId: string,
    fineId: string,
    dto: CollectManagerFineDto,
  ): Promise<ManagerFinanceFineDomain> {
    const rows = (await manager.query(
      `SELECT id, branch_id, member_id, amount_minor::text, waived_minor::text, currency, status
         FROM public.manager_fines
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, fineId],
    )) as Array<{
      id: string;
      branch_id: string;
      member_id: string;
      amount_minor: string;
      waived_minor: string;
      currency: string;
      status: string;
    }>;

    const fine = rows[0];
    if (!fine) throw new ManagerFinanceFinesPaymentsNotFoundException('Fine record not found');
    if (fine.status === 'PAID' || fine.status === 'WAIVED') {
      throw new ManagerFinanceFinesPaymentsConflictException(`Fine is already ${fine.status}`);
    }

    const payable = Math.max(0, Number(fine.amount_minor) - Number(fine.waived_minor));
    const paidNow = dto.amountPaidMinor !== undefined ? Math.min(payable, Math.max(1, dto.amountPaidMinor)) : payable;
    const isFull = paidNow >= payable;
    const paymentId = randomUUID();
    const today = new Date().toISOString().slice(0, 10);

    await manager.query(
      `INSERT INTO public.admin_payments (
        id, library_id, branch_id, receipt_number, member_id, payment_date, amount_minor,
        late_fee_minor, currency, mode, txn_id, received_by, status, remark
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::date, 0, $7::bigint, $8, $9, $10, $11, 'PAID', $12)`,
      [
        paymentId,
        libraryId,
        fine.branch_id,
        `RCP-FINE-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`,
        fine.member_id,
        today,
        paidNow,
        fine.currency || 'INR',
        dto.mode,
        dto.txnId?.trim() ?? null,
        dto.receivedBy?.trim() ?? 'Manager',
        dto.remark?.trim() || 'Fine collection',
      ],
    );

    await manager.query(
      `UPDATE public.manager_fines
          SET payment_id = $3::uuid,
              status = $4,
              paid_at = CASE WHEN $4 = 'PAID' THEN NOW() ELSE paid_at END,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, fineId, paymentId, isFull ? 'PAID' : 'PARTIAL'],
    );

    return this.getFineById(manager, libraryId, fineId);
  }
}
