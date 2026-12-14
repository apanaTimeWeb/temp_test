// RESPONSIBILITY: Parameterized SQL repository for manager membership renewals and reminders.
// FLOW: ManagerFinanceRenewalsService -> ManagerFinanceRenewalsRepository -> PostgreSQL (admin_members, admin_membership_plans, admin_shifts, admin_seats, manager_member_subscriptions, admin_payments, admin_notifications)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ManagerFinanceRenewalsNotFoundException } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-exceptions/manager-finance-renewals.exceptions.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerFinanceRenewalResultDomain,
  ManagerFinanceRenewalRowDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-domain/manager-finance-renewals.domain.js';
import type {
  ManagerFinanceRenewalsListQueryDto,
  RenewManagerMemberDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-dto/manager-finance-renewals.dto.js';

/**
 * [Scope: TENANT_DB] manager-finance-renewals.repository implementation.
 */
@Injectable()
export class ManagerFinanceRenewalsRepository {
  private buildWhere(
    libraryId: string,
    query: ManagerFinanceRenewalsListQueryDto,
  ): { where: string; params: unknown[] } {
    const daysAhead = query.daysAhead ?? 14;
    const params: unknown[] = [libraryId, daysAhead];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL
      AND m.expiry_date IS NOT NULL
      AND m.expiry_date <= (CURRENT_DATE + ($2 || ' days')::interval)::date`;

    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }

    return { where, params };
  }

  async listRenewals(
    manager: EntityManager,
    libraryId: string,
    query: ManagerFinanceRenewalsListQueryDto,
  ): Promise<{ items: ManagerFinanceRenewalRowDomain[]; total: number; page: number; limit: number }> {
    const { where, params } = this.buildWhere(libraryId, query);
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 25)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.admin_members m
        WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;

    const rows = (await manager.query(
      `SELECT
        m.id, m.branch_id AS "branchId", m.member_code AS "smartId", m.name, m.phone,
        m.plan_id AS "planId", COALESCE(p.name, 'Standard') AS "planName",
        COALESCE(p.price_minor, 0)::int AS "planPriceMinor",
        COALESCE(sh.name, 'Full Day') AS "shiftName",
        COALESCE(s.seat_code, 'Unassigned') AS "seatCode",
        m.expiry_date::text AS "expiryDate",
        (m.expiry_date - CURRENT_DATE)::int AS "daysLeft",
        m.status, m.currency
       FROM public.admin_members m
       LEFT JOIN public.admin_membership_plans p ON p.id = m.plan_id AND p.library_id = m.library_id AND p.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
      WHERE ${where}
      ORDER BY m.expiry_date ASC, m.name ASC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as ManagerFinanceRenewalRowDomain[];

    return { items: rows, total: countRows[0]?.total ?? 0, page, limit };
  }

  async listRenewalsForExport(
    manager: EntityManager,
    libraryId: string,
    query: ManagerFinanceRenewalsListQueryDto,
  ): Promise<ManagerFinanceRenewalRowDomain[]> {
    const { where, params } = this.buildWhere(libraryId, query);
    return (await manager.query(
      `SELECT
        m.id, m.branch_id AS "branchId", m.member_code AS "smartId", m.name, m.phone,
        m.plan_id AS "planId", COALESCE(p.name, 'Standard') AS "planName",
        COALESCE(p.price_minor, 0)::int AS "planPriceMinor",
        COALESCE(sh.name, 'Full Day') AS "shiftName",
        COALESCE(s.seat_code, 'Unassigned') AS "seatCode",
        m.expiry_date::text AS "expiryDate",
        (m.expiry_date - CURRENT_DATE)::int AS "daysLeft",
        m.status, m.currency
       FROM public.admin_members m
       LEFT JOIN public.admin_membership_plans p ON p.id = m.plan_id AND p.library_id = m.library_id AND p.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
      WHERE ${where}
      ORDER BY m.expiry_date ASC, m.name ASC
      LIMIT 5000`,
      params,
    )) as ManagerFinanceRenewalRowDomain[];
  }

  async renewMember(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    dto: RenewManagerMemberDto,
  ): Promise<ManagerFinanceRenewalResultDomain> {
    const memberRows = (await manager.query(
      `SELECT id, branch_id, shift_id, expiry_date::text, currency
         FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, memberId],
    )) as Array<{ id: string; branch_id: string; shift_id: string | null; expiry_date: string | null; currency: string }>;

    const member = memberRows[0];
    if (!member) throw new ManagerFinanceRenewalsNotFoundException('Member not found');

    const planRows = (await manager.query(
      `SELECT id, price_minor::text, duration_days, currency
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, dto.planId],
    )) as Array<{ id: string; price_minor: string; duration_days: number; currency: string }>;

    const plan = planRows[0];
    if (!plan) throw new ManagerFinanceRenewalsNotFoundException('Membership plan not found');

    const todayStr = new Date().toISOString().slice(0, 10);
    const baseStart = member.expiry_date && member.expiry_date > todayStr ? member.expiry_date : todayStr;
    const endDt = new Date(baseStart);
    endDt.setUTCDate(endDt.getUTCDate() + (plan.duration_days || 30));
    const newExpiryDate = endDt.toISOString().slice(0, 10);

    const discountMinor = dto.discountMinor ?? 0;
    const planPrice = Number(plan.price_minor);
    const totalAmountMinor = Math.max(0, planPrice - discountMinor);
    const dueFeeMinor = Math.max(0, totalAmountMinor - dto.amountPaidMinor);
    const feeStatus = dueFeeMinor > 0 ? 'DUE' : 'PAID';
    const currency = plan.currency || member.currency || 'INR';
    const receiptNumber = `RCP-REN-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`;

    await manager.query(
      `UPDATE public.admin_members
          SET plan_id = $3::uuid,
              status = 'ACTIVE',
              fee_status = $4,
              expiry_date = $5::date,
              total_paid_minor = COALESCE(total_paid_minor, 0) + $6::bigint,
              due_fee_minor = $7::bigint,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, memberId, dto.planId, feeStatus, newExpiryDate, dto.amountPaidMinor, dueFeeMinor],
    );

    await manager.query(
      `INSERT INTO public.manager_member_subscriptions (
        id, library_id, branch_id, member_id, plan_id, shift_id, start_date, end_date,
        base_amount_minor, discount_minor, total_amount_minor, paid_amount_minor, due_amount_minor, currency, status
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::date, $8::date, $9::bigint, $10::bigint, $11::bigint, $12::bigint, $13::bigint, $14, 'ACTIVE')`,
      [
        randomUUID(),
        libraryId,
        member.branch_id,
        memberId,
        dto.planId,
        member.shift_id,
        baseStart,
        newExpiryDate,
        planPrice,
        discountMinor,
        totalAmountMinor,
        dto.amountPaidMinor,
        dueFeeMinor,
        currency,
      ],
    );

    await manager.query(
      `INSERT INTO public.admin_payments (
        id, library_id, branch_id, receipt_number, member_id, payment_date, amount_minor,
        late_fee_minor, currency, mode, status, remark
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::date, $7::bigint, 0, $8, $9, 'PAID', $10)`,
      [
        randomUUID(),
        libraryId,
        member.branch_id,
        receiptNumber,
        memberId,
        todayStr,
        dto.amountPaidMinor,
        currency,
        dto.paymentMode,
        dto.remark?.trim() || 'Membership renewal',
      ],
    );

    return {
      memberId,
      newExpiryDate,
      receiptNumber,
      amountPaidMinor: dto.amountPaidMinor,
      dueFeeMinor,
      status: 'ACTIVE',
    };
  }

  async sendReminder(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
  ): Promise<{ memberId: string; sent: boolean }> {
    const rows = (await manager.query(
      `SELECT id, branch_id, name, expiry_date::text
         FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, memberId],
    )) as Array<{ id: string; branch_id: string; name: string; expiry_date: string | null }>;

    const member = rows[0];
    if (!member) throw new ManagerFinanceRenewalsNotFoundException('Member not found');

    await manager.query(
      `INSERT INTO public.admin_notifications (
        id, library_id, branch_id, title, message, category, priority, is_read
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, 'RENEWAL', 'HIGH', false)`,
      [
        randomUUID(),
        libraryId,
        member.branch_id,
        `Renewal Reminder: ${member.name}`,
        `Membership renewal reminder triggered for ${member.name} (expiry: ${member.expiry_date ?? 'N/A'})`,
      ],
    );

    return { memberId, sent: true };
  }
}
