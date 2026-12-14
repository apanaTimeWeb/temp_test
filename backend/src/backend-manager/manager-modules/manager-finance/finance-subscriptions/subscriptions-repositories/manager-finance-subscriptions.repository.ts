// RESPONSIBILITY: Parameterized SQL repository for manager member subscriptions (manager_member_subscriptions).
// FLOW: ManagerFinanceSubscriptionsService -> ManagerFinanceSubscriptionsRepository -> PostgreSQL (manager_member_subscriptions, admin_members, admin_membership_plans, admin_shifts)

import { Injectable } from '@nestjs/common';

import { ManagerFinanceSubscriptionsNotFoundException } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-exceptions/manager-finance-subscriptions.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinanceSubscriptionDomain } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-domain/manager-finance-subscriptions.domain.js';
import type { ManagerFinanceSubscriptionsQueryDto } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-dto/manager-finance-subscriptions.dto.js';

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
    return { where, params };
  }

  async listSubscriptions(
    manager: EntityManager,
    libraryId: string,
    query: ManagerFinanceSubscriptionsQueryDto,
  ): Promise<{ items: ManagerFinanceSubscriptionDomain[]; total: number; page: number; limit: number }> {
    const { where, params } = this.buildWhere(libraryId, query);
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 25)));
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
}
