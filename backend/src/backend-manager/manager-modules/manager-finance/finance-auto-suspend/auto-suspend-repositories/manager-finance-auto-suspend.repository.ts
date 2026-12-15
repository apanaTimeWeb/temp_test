// RESPONSIBILITY: Parameterized SQL repository for manager finance auto-suspend queue, suspend, and reinstate actions.
// FLOW: ManagerFinanceAutoSuspendService -> ManagerFinanceAutoSuspendRepository -> PostgreSQL (admin_members, admin_seats, admin_auto_suspend_rules, manager_seat_allocation_history)

import { Injectable } from '@nestjs/common';

import { ManagerFinanceAutoSuspendNotFoundException } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-exceptions/manager-finance-auto-suspend.exceptions.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerFinanceAutoSuspendConfigDomain,
  ManagerFinanceAutoSuspendItemDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-domain/manager-finance-auto-suspend.domain.js';
import type { ManagerAutoSuspendQueryDto } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-dto/manager-finance-auto-suspend.dto.js';

/**
 * [Scope: TENANT_DB] manager-finance-auto-suspend.repository implementation.
 */
@Injectable()
export class ManagerFinanceAutoSuspendRepository {
  async listQueue(
    manager: EntityManager,
    libraryId: string,
    query: ManagerAutoSuspendQueryDto,
  ): Promise<ManagerFinanceAutoSuspendItemDomain[]> {
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    if (query.branchId) {
      params.push(query.branchId);
      branchFilter = ` AND m.branch_id = $${params.length}::uuid`;
    }

    let statusFilter = ` AND (m.status = 'SUSPENDED' OR m.fee_status = 'DUE' OR COALESCE(m.consecutive_absent_days, 0) >= 3 OR (m.expiry_date IS NOT NULL AND m.expiry_date < CURRENT_DATE))`;
    if (query.status?.trim()) {
      params.push(query.status.trim().toUpperCase());
      statusFilter = ` AND m.status = $${params.length}`;
    }
    let searchFilter = '';
    if (query.search?.trim()) {
      params.push(`%${query.search.trim()}%`);
      searchFilter = ` AND (LOWER(m.name) LIKE LOWER($${params.length}) OR LOWER(m.member_code) LIKE LOWER($${params.length}) OR m.phone LIKE $${params.length})`;
    }

    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 100));
    const offset = (page - 1) * limit;
    params.push(limit, offset);

    const rows = (await manager.query(
      `SELECT
        m.id, m.branch_id AS "branchId", m.member_code AS "smartId",
        m.name AS "studentName", m.phone, s.seat_code AS "seatCode",
        COALESCE(sh.name, 'Full Day') AS shift,
        (SELECT MAX(p.payment_date)::text
           FROM public.admin_payments p
          WHERE p.library_id = m.library_id AND p.member_id = m.id AND p.deleted_at IS NULL
            AND p.status::text IN ('PAID', 'COMPLETED')) AS "lastPaymentDate",
        CASE
          WHEN m.expiry_date IS NOT NULL AND m.expiry_date < CURRENT_DATE THEN GREATEST(0, CURRENT_DATE - m.expiry_date)::int
          ELSE COALESCE(m.consecutive_absent_days, 0)::int
        END AS "daysOverdue",
        COALESCE(m.expiry_date::text, m.updated_at::date::text) AS "suspendedSince",
        m.status, m.fee_status AS "feeStatus",
        COALESCE(m.due_fee_minor, 0)::double precision AS "dueFeeMinor",
        COALESCE(m.consecutive_absent_days, 0)::int AS "consecutiveAbsentDays",
        m.expiry_date::text AS "expiryDate",
        CASE
          WHEN m.status = 'SUSPENDED' THEN 'Suspended'
          WHEN COALESCE(m.due_fee_minor, 0) > 0 THEN 'Overdue Fee'
          WHEN COALESCE(m.consecutive_absent_days, 0) >= 3 THEN 'Consecutive Absences'
          ELSE 'Membership Expired'
        END AS reason
       FROM public.admin_members m
       LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
      WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL${branchFilter}${statusFilter}${searchFilter}
      ORDER BY m.due_fee_minor DESC, m.consecutive_absent_days DESC
      LIMIT $${params.length - 1}::int OFFSET $${params.length}::int`,
      params,
    )) as ManagerFinanceAutoSuspendItemDomain[];

    return rows;
  }

  async getSummaryConfig(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<ManagerFinanceAutoSuspendConfigDomain> {
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND branch_id = $${params.length}::uuid`;
    }
    const [ruleRows, statRows] = await Promise.all([
      manager.query(
        `SELECT overdue_grace_days::int AS days_before_suspend
           FROM public.admin_auto_suspend_rules
          WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}
          ORDER BY enabled DESC, updated_at DESC
          LIMIT 1`,
        params,
      ) as Promise<Array<{ days_before_suspend: number }>>,
      manager.query(
        `SELECT
          COUNT(*) FILTER (WHERE status = 'SUSPENDED')::int AS currently_suspended,
          COUNT(*) FILTER (WHERE status = 'ACTIVE' AND updated_at >= date_trunc('month', CURRENT_DATE))::int AS restored_month
         FROM public.admin_members
        WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}`,
        params,
      ) as Promise<Array<{ currently_suspended: number; restored_month: number }>>,
    ]);
    return {
      daysBeforeSuspend: ruleRows[0]?.days_before_suspend ?? 7,
      currentlySuspended: statRows[0]?.currently_suspended ?? 0,
      autoRestoredThisMonth: statRows[0]?.restored_month ?? 0,
      manualRestores: statRows[0]?.restored_month ?? 0,
    };
  }

  private async getMemberItem(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<ManagerFinanceAutoSuspendItemDomain> {
    const rows = (await manager.query(
      `SELECT
        m.id, m.branch_id AS "branchId", m.member_code AS "smartId",
        m.name AS "studentName", m.phone, s.seat_code AS "seatCode",
        COALESCE(sh.name, 'Full Day') AS shift,
        (SELECT MAX(p.payment_date)::text
           FROM public.admin_payments p
          WHERE p.library_id = m.library_id AND p.member_id = m.id AND p.deleted_at IS NULL
            AND p.status::text IN ('PAID', 'COMPLETED')) AS "lastPaymentDate",
        CASE
          WHEN m.expiry_date IS NOT NULL AND m.expiry_date < CURRENT_DATE THEN GREATEST(0, CURRENT_DATE - m.expiry_date)::int
          ELSE COALESCE(m.consecutive_absent_days, 0)::int
        END AS "daysOverdue",
        COALESCE(m.expiry_date::text, m.updated_at::date::text) AS "suspendedSince",
        m.status, m.fee_status AS "feeStatus",
        COALESCE(m.due_fee_minor, 0)::double precision AS "dueFeeMinor",
        COALESCE(m.consecutive_absent_days, 0)::int AS "consecutiveAbsentDays",
        m.expiry_date::text AS "expiryDate",
        CASE WHEN m.status = 'SUSPENDED' THEN 'Suspended' ELSE 'Active' END AS reason
       FROM public.admin_members m
       LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
      WHERE m.library_id = $1::uuid AND m.id = $2::uuid AND m.deleted_at IS NULL`,
      [libraryId, id],
    )) as ManagerFinanceAutoSuspendItemDomain[];

    if (!rows[0]) throw new ManagerFinanceAutoSuspendNotFoundException('Member not found');
    return rows[0];
  }

  async suspendMember(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
  ): Promise<ManagerFinanceAutoSuspendItemDomain> {
    const memberRows = (await manager.query(
      `SELECT id, branch_id, seat_id FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, memberId],
    )) as Array<{ id: string; branch_id: string; seat_id: string | null }>;

    const member = memberRows[0];
    if (!member) throw new ManagerFinanceAutoSuspendNotFoundException('Member not found');

    const ruleRows = (await manager.query(
      `SELECT release_seat_on_suspend FROM public.admin_auto_suspend_rules
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, member.branch_id],
    )) as Array<{ release_seat_on_suspend: boolean }>;

    const shouldReleaseSeat = ruleRows[0]?.release_seat_on_suspend ?? false;

    await manager.query(
      `UPDATE public.admin_members
          SET status = 'SUSPENDED',
              seat_id = CASE WHEN $3 THEN NULL ELSE seat_id END,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, memberId, shouldReleaseSeat],
    );

    if (shouldReleaseSeat && member.seat_id) {
      await manager.query(
        `UPDATE public.admin_seats SET status = 'AVAILABLE', updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $3::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, member.seat_id, member.branch_id],
      );
      await manager.query(
        `UPDATE public.manager_seat_allocation_history
            SET status = 'RELEASED', occupied_till = CURRENT_DATE, updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $3::uuid AND member_id = $2::uuid AND status = 'ACTIVE' AND deleted_at IS NULL`,
        [libraryId, memberId, member.branch_id],
      );
    }

    return this.getMemberItem(manager, libraryId, memberId);
  }

  async reinstateMember(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
  ): Promise<ManagerFinanceAutoSuspendItemDomain> {
    const updatedRaw = await manager.query(
      `UPDATE public.admin_members
          SET status = 'ACTIVE',
              fee_status = 'PAID',
              due_fee_minor = 0,
              consecutive_absent_days = 0,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING id`,
      [libraryId, memberId],
    );
    const updated = (Array.isArray(updatedRaw[0]) ? updatedRaw[0] : updatedRaw) as Array<{ id: string }>;

    if (!updated[0]) throw new ManagerFinanceAutoSuspendNotFoundException('Member not found');
    return this.getMemberItem(manager, libraryId, memberId);
  }
}
