// RESPONSIBILITY: Parameterized SQL repository for manager member subscriptions (manager_member_subscriptions).
// FLOW: ManagerFinanceSubscriptionsService -> ManagerFinanceSubscriptionsRepository -> PostgreSQL (manager_member_subscriptions, admin_members, admin_membership_plans, admin_shifts)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ManagerFinanceSubscriptionsNotFoundException } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-exceptions/manager-finance-subscriptions.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinanceSubscriptionDomain } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-domain/manager-finance-subscriptions.domain.js';
import type {
  ManagerFinanceSubscriptionsQueryDto,
  RenewManagerSubscriptionDto,
  UpgradeManagerSubscriptionDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-dto/manager-finance-subscriptions.dto.js';

/**
 * [Scope: TENANT_DB] manager-finance-subscriptions.repository implementation.
 */
@Injectable()
export class ManagerFinanceSubscriptionsRepository {
  private buildWhere(
    libraryId: string,
    query: ManagerFinanceSubscriptionsQueryDto,
  ): { where: string; params: unknown[] } {
    const params: unknown[] = [libraryId];
    let where = `sub.library_id = $1::uuid AND sub.deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND sub.branch_id = $${params.length}::uuid`;
    }
    if (query.memberId) {
      params.push(query.memberId);
      where += ` AND sub.member_id = $${params.length}::uuid`;
    }
    if (query.status?.trim()) {
      params.push(query.status.trim().toUpperCase());
      where += ` AND sub.status = $${params.length}`;
    }
    if (query.search?.trim()) {
      params.push(`%${query.search.trim()}%`);
      where += ` AND (m.name ILIKE $${params.length} OR m.member_code ILIKE $${params.length} OR COALESCE(p.name, '') ILIKE $${params.length})`;
    }
    return { where, params };
  }

  async listSubscriptions(
    manager: EntityManager,
    libraryId: string,
    query: ManagerFinanceSubscriptionsQueryDto,
  ): Promise<{ items: ManagerFinanceSubscriptionDomain[]; total: number; page: number; limit: number }> {
    const { where, params } = this.buildWhere(libraryId, query);
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 100)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.manager_member_subscriptions sub
         JOIN public.admin_members m
           ON m.id = sub.member_id
          AND m.library_id = sub.library_id
          AND m.deleted_at IS NULL
        WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;

    const rows = (await manager.query(
      `SELECT
        sub.id, sub.branch_id AS "branchId", sub.member_id AS "memberId",
        m.member_code AS "smartId", m.name AS "studentName",
        sub.plan_id AS "planId", COALESCE(p.name, 'Standard') AS "planName",
        COALESCE(sh.name, 'Full Day') AS "shiftName",
        sub.start_date::text AS "startDate", sub.end_date::text AS "endDate",
        sub.base_amount_minor::int AS "baseAmountMinor",
        sub.discount_minor::int AS "discountMinor",
        sub.total_amount_minor::int AS "totalAmountMinor",
        sub.paid_amount_minor::int AS "paidAmountMinor",
        sub.due_amount_minor::int AS "dueAmountMinor",
        sub.currency, sub.status
       FROM public.manager_member_subscriptions sub
       JOIN public.admin_members m ON m.id = sub.member_id AND m.library_id = sub.library_id AND m.deleted_at IS NULL
       LEFT JOIN public.admin_membership_plans p ON p.id = sub.plan_id AND p.library_id = sub.library_id AND p.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = sub.shift_id AND sh.library_id = sub.library_id AND sh.deleted_at IS NULL
      WHERE ${where}
      ORDER BY sub.start_date DESC, sub.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as ManagerFinanceSubscriptionDomain[];

    return { items: rows, total: countRows[0]?.total ?? 0, page, limit };
  }

  async listSubscriptionsForExport(
    manager: EntityManager,
    libraryId: string,
    query: ManagerFinanceSubscriptionsQueryDto,
  ): Promise<ManagerFinanceSubscriptionDomain[]> {
    const { where, params } = this.buildWhere(libraryId, query);
    return (await manager.query(
      `SELECT
        sub.id, sub.branch_id AS "branchId", sub.member_id AS "memberId",
        m.member_code AS "smartId", m.name AS "studentName",
        sub.plan_id AS "planId", COALESCE(p.name, 'Standard') AS "planName",
        COALESCE(sh.name, 'Full Day') AS "shiftName",
        sub.start_date::text AS "startDate", sub.end_date::text AS "endDate",
        sub.base_amount_minor::int AS "baseAmountMinor",
        sub.discount_minor::int AS "discountMinor",
        sub.total_amount_minor::int AS "totalAmountMinor",
        sub.paid_amount_minor::int AS "paidAmountMinor",
        sub.due_amount_minor::int AS "dueAmountMinor",
        sub.currency, sub.status
       FROM public.manager_member_subscriptions sub
       JOIN public.admin_members m ON m.id = sub.member_id AND m.library_id = sub.library_id AND m.deleted_at IS NULL
       LEFT JOIN public.admin_membership_plans p ON p.id = sub.plan_id AND p.library_id = sub.library_id AND p.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = sub.shift_id AND sh.library_id = sub.library_id AND sh.deleted_at IS NULL
      WHERE ${where}
      ORDER BY sub.start_date DESC, sub.created_at DESC
      LIMIT 5000`,
      params,
    )) as ManagerFinanceSubscriptionDomain[];
  }

  async getSubscriptionById(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<ManagerFinanceSubscriptionDomain> {
    const rows = (await manager.query(
      `SELECT
        sub.id, sub.branch_id AS "branchId", sub.member_id AS "memberId",
        m.member_code AS "smartId", m.name AS "studentName",
        sub.plan_id AS "planId", COALESCE(p.name, 'Standard') AS "planName",
        COALESCE(sh.name, 'Full Day') AS "shiftName",
        sub.start_date::text AS "startDate", sub.end_date::text AS "endDate",
        sub.base_amount_minor::int AS "baseAmountMinor",
        sub.discount_minor::int AS "discountMinor",
        sub.total_amount_minor::int AS "totalAmountMinor",
        sub.paid_amount_minor::int AS "paidAmountMinor",
        sub.due_amount_minor::int AS "dueAmountMinor",
        sub.currency, sub.status
       FROM public.manager_member_subscriptions sub
       JOIN public.admin_members m ON m.id = sub.member_id AND m.library_id = sub.library_id AND m.deleted_at IS NULL
       LEFT JOIN public.admin_membership_plans p ON p.id = sub.plan_id AND p.library_id = sub.library_id AND p.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = sub.shift_id AND sh.library_id = sub.library_id AND sh.deleted_at IS NULL
      WHERE sub.library_id = $1::uuid AND sub.id = $2::uuid AND sub.deleted_at IS NULL`,
      [libraryId, id],
    )) as ManagerFinanceSubscriptionDomain[];

    if (!rows[0]) throw new ManagerFinanceSubscriptionsNotFoundException('Subscription not found');
    return rows[0];
  }

  async cancelSubscription(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<ManagerFinanceSubscriptionDomain> {
    const existing = (await manager.query(
      `SELECT id
         FROM public.manager_member_subscriptions
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id],
    )) as Array<{ id: string }>;

    if (!existing[0]) throw new ManagerFinanceSubscriptionsNotFoundException('Subscription not found');

    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET status = 'CANCELLED', updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, id],
    );

    return this.getSubscriptionById(manager, libraryId, id);
  }

  async renewSubscription(
    manager: EntityManager,
    libraryId: string,
    id: string,
    dto: RenewManagerSubscriptionDto,
  ): Promise<ManagerFinanceSubscriptionDomain> {
    const existing = (await manager.query(
      `SELECT id, branch_id, member_id, end_date::text, currency
         FROM public.manager_member_subscriptions
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id],
    )) as Array<{ id: string; branch_id: string; member_id: string; end_date: string; currency: string }>;

    const sub = existing[0];
    if (!sub) throw new ManagerFinanceSubscriptionsNotFoundException('Subscription not found');

    const todayStr = new Date().toISOString().slice(0, 10);
    const newStart = sub.end_date > todayStr ? sub.end_date : todayStr;
    const endDt = new Date(newStart);
    endDt.setUTCMonth(endDt.getUTCMonth() + dto.months);
    const newEnd = endDt.toISOString().slice(0, 10);

    const discountMinor = dto.discountMinor ?? 0;
    const totalMinor = dto.amountPaidMinor;
    const baseMinor = totalMinor + discountMinor;
    const receiptNumber = `RCP-SUB-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`;

    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET start_date = $3::date,
              end_date = $4::date,
              base_amount_minor = $5::bigint,
              discount_minor = $6::bigint,
              total_amount_minor = $7::bigint,
              paid_amount_minor = $7::bigint,
              due_amount_minor = 0,
              status = 'ACTIVE',
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, id, newStart, newEnd, baseMinor, discountMinor, totalMinor],
    );

    await manager.query(
      `UPDATE public.admin_members
          SET status = 'ACTIVE',
              fee_status = 'PAID',
              expiry_date = $3::date,
              total_paid_minor = COALESCE(total_paid_minor, 0) + $4::bigint,
              due_fee_minor = 0,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, sub.member_id, newEnd, totalMinor],
    );

    await manager.query(
      `INSERT INTO public.admin_payments (
        id, library_id, branch_id, receipt_number, member_id, payment_date, amount_minor,
        late_fee_minor, currency, mode, txn_id, status, remark
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::date, $7::bigint, 0, $8, $9, $10, 'PAID', $11)`,
      [
        randomUUID(),
        libraryId,
        sub.branch_id,
        receiptNumber,
        sub.member_id,
        todayStr,
        totalMinor,
        sub.currency || 'INR',
        dto.paymentMode.trim().toUpperCase(),
        dto.referenceNo?.trim() || null,
        `Subscription renewed (${dto.months} month(s))`,
      ],
    );

    return this.getSubscriptionById(manager, libraryId, id);
  }

  async upgradeSubscription(
    manager: EntityManager,
    libraryId: string,
    id: string,
    dto: UpgradeManagerSubscriptionDto,
  ): Promise<ManagerFinanceSubscriptionDomain> {
    const existing = (await manager.query(
      `SELECT id, branch_id, member_id, shift_id, currency
         FROM public.manager_member_subscriptions
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id],
    )) as Array<{ id: string; branch_id: string; member_id: string; shift_id: string | null; currency: string }>;

    const sub = existing[0];
    if (!sub) throw new ManagerFinanceSubscriptionsNotFoundException('Subscription not found');

    const shiftRows = (await manager.query(
      `SELECT id FROM public.admin_shifts
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND name ILIKE $2
        LIMIT 1`,
      [libraryId, `%${dto.newShiftName.trim()}%`],
    )) as Array<{ id: string }>;
    const resolvedShiftId = shiftRows[0]?.id ?? sub.shift_id;

    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET shift_id = COALESCE($3::uuid, shift_id),
              total_amount_minor = total_amount_minor + $4::bigint,
              paid_amount_minor = paid_amount_minor + $4::bigint,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, id, resolvedShiftId, dto.netPayableMinor],
    );

    await manager.query(
      `UPDATE public.admin_members
          SET shift_id = COALESCE($3::uuid, shift_id),
              total_paid_minor = COALESCE(total_paid_minor, 0) + $4::bigint,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, sub.member_id, resolvedShiftId, dto.netPayableMinor],
    );

    if (dto.netPayableMinor > 0) {
      const todayStr = new Date().toISOString().slice(0, 10);
      await manager.query(
        `INSERT INTO public.admin_payments (
          id, library_id, branch_id, receipt_number, member_id, payment_date, amount_minor,
          late_fee_minor, currency, mode, status, remark
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::date, $7::bigint, 0, $8, $9, 'PAID', $10)`,
        [
          randomUUID(),
          libraryId,
          sub.branch_id,
          `RCP-UPG-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`,
          sub.member_id,
          todayStr,
          dto.netPayableMinor,
          sub.currency || 'INR',
          (dto.paymentMode || 'UPI').trim().toUpperCase(),
          `Pro-rata upgrade to ${dto.newPlanName} (${dto.newShiftName})`,
        ],
      );
    }

    return this.getSubscriptionById(manager, libraryId, id);
  }
}
