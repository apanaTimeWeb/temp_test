// RESPONSIBILITY: Read-only parameterized SQL queries for auto-suspend queue, rules summary, and tenant business date.
// FLOW: service | write repo -> ManagerFinanceAutoSuspendReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_AUTO_SUSPEND_LIMITS } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-constants/manager-finance-auto-suspend.constants.js';
import { ManagerFinanceAutoSuspendNotFoundException } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-exceptions/manager-finance-auto-suspend.exceptions.js';
import { ManagerFinanceAutoSuspendMapper } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-mappers/manager-finance-auto-suspend.mapper.js';
import { buildAutoSuspendSelect } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-repositories/manager-finance-auto-suspend-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerFinanceAutoSuspendConfigDomain,
  ManagerFinanceAutoSuspendItemDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-domain/manager-finance-auto-suspend.domain.js';
import type {
  ManagerAutoSuspendListFilters,
  ManagerAutoSuspendRow,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-types/manager-finance-auto-suspend.types.js';

const QUEUE_REASON_EXPR = `
  CASE
    WHEN m.status::text = 'SUSPENDED' THEN 'Suspended'
    WHEN COALESCE(m.due_fee_minor, 0) > 0 THEN 'Overdue Fee'
    WHEN COALESCE(m.consecutive_absent_days, 0) >= ${MANAGER_AUTO_SUSPEND_LIMITS.DEFAULT_ABSENT_THRESHOLD} THEN 'Consecutive Absences'
    ELSE 'Membership Expired'
  END
`;

@Injectable()
export class ManagerFinanceAutoSuspendReadRepository {
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
  }

  async resolveTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
    const rows = (await manager.query(
      `SELECT to_char(NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(timezone), ''), 'Asia/Kolkata'), 'YYYY-MM-DD') AS "businessDate"
         FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId],
    )) as Array<{ businessDate?: string }>;
    const raw = rows[0]?.businessDate;
    if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  }

  async listQueue(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerAutoSuspendListFilters,
  ): Promise<{ items: ManagerFinanceAutoSuspendItemDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId, filters.businessDate];
    const dateRef = '$2';
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    if (filters.status) {
      params.push(filters.status);
      where += ` AND m.status = $${params.length}::public.admin_members_status_enum`;
    } else {
      const ruleParams: unknown[] = [libraryId];
      let ruleBranchSql = '';
      if (filters.branchId) {
        ruleParams.push(filters.branchId);
        ruleBranchSql = ` AND branch_id = $2::uuid`;
      }
      const ruleRows = (await manager.query(
        `SELECT overdue_grace_days::int AS grace_days FROM public.admin_auto_suspend_rules
          WHERE library_id = $1::uuid AND enabled = true AND deleted_at IS NULL${ruleBranchSql}
          ORDER BY updated_at DESC, id DESC LIMIT 1`,
        ruleParams,
      )) as Array<{ grace_days?: number }>;
      const graceDays = Math.max(0, Number(ruleRows[0]?.grace_days ?? 0));
      params.push(graceDays);
      where += ` AND (
        m.status::text = 'SUSPENDED'
        OR (
          (m.fee_status::text = 'DUE' OR COALESCE(m.consecutive_absent_days, 0) >= ${MANAGER_AUTO_SUSPEND_LIMITS.DEFAULT_ABSENT_THRESHOLD} OR (m.expiry_date IS NOT NULL AND m.expiry_date < (${dateRef}::date - $${params.length}::int)))
          AND NOT EXISTS (
            SELECT 1 FROM public.manager_payment_promises pp
             WHERE pp.library_id = m.library_id AND pp.branch_id = m.branch_id AND pp.member_id = m.id
               AND pp.status::text = 'PENDING' AND pp.promised_amount_minor > 0
               AND pp.expected_date >= ${dateRef}::date AND pp.expected_date <= (${dateRef}::date + 30)
               AND pp.deleted_at IS NULL
          )
          AND NOT EXISTS (
            SELECT 1 FROM public.manager_member_subscriptions sub
             WHERE sub.library_id = m.library_id AND sub.branch_id = m.branch_id AND sub.member_id = m.id
               AND sub.status::text = 'ACTIVE' AND sub.end_date >= ${dateRef}::date
               AND sub.end_date > COALESCE(m.expiry_date, (${dateRef}::date - 1))
               AND sub.deleted_at IS NULL
          )
          AND NOT EXISTS (
            SELECT 1 FROM public.manager_member_attendances ma
             WHERE ma.library_id = m.library_id AND ma.branch_id = m.branch_id AND ma.member_id = m.id
               AND ma.attendance_date = ${dateRef}::date
               AND ma.status::text IN ('PRESENT', 'CHECKED_IN', 'CHECKED_OUT', 'LATE', 'OVERSTAY')
               AND ma.deleted_at IS NULL
          )
        )
      )`;
    }
    if (filters.search) {
      const escaped = filters.search.replace(/[%_\\]/g, '\\$&');
      params.push(`%${escaped}%`);
      where += ` AND (LOWER(m.name) LIKE LOWER($${params.length}) ESCAPE '\\' OR LOWER(COALESCE(m.member_code, '')) LIKE LOWER($${params.length}) ESCAPE '\\' OR m.phone LIKE $${params.length} ESCAPE '\\')`;
    }

    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(MANAGER_AUTO_SUSPEND_LIMITS.LIST_LIMIT_MAX, Math.max(1, filters.limit ?? MANAGER_AUTO_SUSPEND_LIMITS.LIST_LIMIT_MAX));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_members m WHERE ${where}`,
      params,
    )) as Array<{ total: number | string }>;
    const total = Number(countRows[0]?.total ?? 0);

    const rowParams = [...params, limit, offset];
    const rows = (await manager.query(
      `SELECT ${buildAutoSuspendSelect(dateRef, QUEUE_REASON_EXPR)}
         FROM public.admin_members m
         LEFT JOIN public.admin_seats s
           ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
         LEFT JOIN public.admin_shifts sh
           ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
        WHERE ${where}
        ORDER BY m.due_fee_minor DESC, m.consecutive_absent_days DESC, m.id ASC
        LIMIT $${rowParams.length - 1}::int OFFSET $${rowParams.length}::int`,
      rowParams,
    )) as ManagerAutoSuspendRow[];

    return { items: rows.map((row) => ManagerFinanceAutoSuspendMapper.toDomain(row)), total, page, limit };
  }

  async getSummaryConfig(
    manager: EntityManager,
    libraryId: string,
    businessDate: string,
    branchId?: string,
  ): Promise<ManagerFinanceAutoSuspendConfigDomain> {
    const ruleParams: unknown[] = [libraryId];
    const statParams: unknown[] = [libraryId, businessDate];
    let ruleBranch = '';
    let statBranch = '';
    if (branchId) {
      ruleParams.push(branchId);
      ruleBranch = ` AND branch_id = $${ruleParams.length}::uuid`;
      statParams.push(branchId);
      statBranch = ` AND branch_id = $${statParams.length}::uuid`;
    }
    const [ruleRows, statRows, auditRows] = await Promise.all([
      manager.query(
        `SELECT overdue_grace_days::int AS days_before_suspend,
                max_consecutive_absent_days::int AS max_consecutive_absent_days,
                release_seat_on_suspend,
                send_whatsapp_warning,
                enabled
           FROM public.admin_auto_suspend_rules
          WHERE library_id = $1::uuid AND deleted_at IS NULL${ruleBranch}
          ORDER BY enabled DESC, updated_at DESC, id DESC LIMIT 1`,
        ruleParams,
      ) as Promise<Array<{ days_before_suspend: number; max_consecutive_absent_days?: number; release_seat_on_suspend?: boolean; send_whatsapp_warning?: boolean; enabled?: boolean }>>,
      manager.query(
        `SELECT COUNT(*) FILTER (WHERE status::text = 'SUSPENDED')::int AS currently_suspended
           FROM public.admin_members
          WHERE library_id = $1::uuid AND deleted_at IS NULL${statBranch}`,
        ruleParams,
      ) as Promise<Array<{ currently_suspended: number }>>,
      manager.query(
        `SELECT
          COUNT(*) FILTER (WHERE a.operation IN ('AUTO_REINSTATED', 'MEMBER_AUTO_REINSTATED'))::int AS auto_restored_month,
          COUNT(*) FILTER (WHERE a.operation IN ('MEMBER_REINSTATED', 'FINANCE.AUTO_SUSPEND.MEMBER_RESTORED'))::int AS manual_restores
         FROM public.audit_logs a
        WHERE a.library_id = $1::uuid AND a.outcome = 'SUCCESS'
          AND a.occurred_at >= date_trunc('month', $2::date)${branchId ? ` AND EXISTS (SELECT 1 FROM public.admin_members m WHERE m.id::text = a.resource_id AND m.library_id = a.library_id AND m.branch_id = $3::uuid AND m.deleted_at IS NULL)` : ''}`,
        statParams,
      ) as Promise<Array<{ auto_restored_month: number; manual_restores: number }>>,
    ]);
    const rule = ruleRows[0];
    return {
      daysBeforeSuspend: Number(rule?.days_before_suspend ?? MANAGER_AUTO_SUSPEND_LIMITS.DEFAULT_GRACE_DAYS),
      currentlySuspended: Number(statRows[0]?.currently_suspended ?? 0),
      autoRestoredThisMonth: Number(auditRows[0]?.auto_restored_month ?? 0),
      manualRestores: Number(auditRows[0]?.manual_restores ?? 0),
      ...(rule ? {
        maxConsecutiveAbsentDays: Number(rule.max_consecutive_absent_days ?? MANAGER_AUTO_SUSPEND_LIMITS.DEFAULT_ABSENT_THRESHOLD),
        releaseSeatOnSuspend: Boolean(rule.release_seat_on_suspend),
        sendWhatsappWarning: Boolean(rule.send_whatsapp_warning),
        ruleEnabled: Boolean(rule.enabled),
      } : {}),
    };
  }

  async getMemberItem(
    manager: EntityManager,
    libraryId: string,
    id: string,
    businessDate: string,
  ): Promise<ManagerFinanceAutoSuspendItemDomain> {
    const rows = (await manager.query(
      `SELECT ${buildAutoSuspendSelect('$3', `CASE WHEN m.status::text = 'SUSPENDED' THEN 'Suspended' ELSE 'Active' END`)}
         FROM public.admin_members m
         LEFT JOIN public.admin_seats s
           ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
         LEFT JOIN public.admin_shifts sh
           ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND m.id = $2::uuid AND m.deleted_at IS NULL`,
      [libraryId, id, businessDate],
    )) as ManagerAutoSuspendRow[];

    if (!rows[0]) throw new ManagerFinanceAutoSuspendNotFoundException('Member not found');
    return ManagerFinanceAutoSuspendMapper.toDomain(rows[0]);
  }
}
