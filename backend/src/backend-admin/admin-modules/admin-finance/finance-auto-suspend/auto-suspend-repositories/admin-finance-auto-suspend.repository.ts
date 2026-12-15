// RESPONSIBILITY: Repository for TENANT_DB admin_auto_suspend_rules & automated member suspension (Rule 7).
// FLOW: AdminFinanceAutoSuspendService -> AdminFinanceAutoSuspendRepository -> PostgreSQL (admin_auto_suspend_rules, admin_members)

import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import type { EntityManager } from 'typeorm';
import type { AdminFinanceAutoSuspendRuleDomain } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-domain/admin-finance-auto-suspend.domain.js';

interface AutoSuspendRuleRow {
  id: string;
  library_id: string;
  branch_id: string;
  enabled: boolean;
  overdue_grace_days: number;
  max_consecutive_absent_days: number;
  release_seat_on_suspend: boolean;
  updated_at: Date | string;
}

@Injectable()
export class AdminFinanceAutoSuspendRepository {
  private mapRuleRow(r: AutoSuspendRuleRow): AdminFinanceAutoSuspendRuleDomain {
    return {
      id: r.id,
      libraryId: r.library_id,
      branchId: r.branch_id,
      enabled: Boolean(r.enabled),
      overdueGraceDays: Number(r.overdue_grace_days),
      maxConsecutiveAbsentDays: Number(r.max_consecutive_absent_days),
      releaseSeatOnSuspend: Boolean(r.release_seat_on_suspend),
      updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : String(r.updated_at),
    };
  }

  /**
   * [Scope: TENANT_DB] Lists auto-suspend rules for tenant/branch with pagination.
   */
  async listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    page = 1,
    limit = 25,
  ): Promise<{ items: AdminFinanceAutoSuspendRuleDomain[]; total: number }> {
    const countRows = (await manager.query(
      `SELECT COUNT(*)::text AS total
       FROM public.admin_auto_suspend_rules
       WHERE library_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid) AND deleted_at IS NULL`,
      [libraryId, branchId ?? null],
    )) as Array<{ total: string }>;
    const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
    const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
    const rows = (await manager.query(
      `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, enabled,
              overdue_grace_days, max_consecutive_absent_days, release_seat_on_suspend, updated_at
       FROM public.admin_auto_suspend_rules
       WHERE library_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid) AND deleted_at IS NULL
       ORDER BY updated_at DESC
       LIMIT $3 OFFSET $4`,
      [libraryId, branchId ?? null, safeLimit, offset],
    )) as AutoSuspendRuleRow[];

    return { items: rows.map((r) => this.mapRuleRow(r)), total };
  }

  /**
   * [Scope: TENANT_DB] Upserts branch auto-suspend policy.
   */
  async upsertRule(
    manager: EntityManager,
    input: { libraryId: string; branchId: string; enabled: boolean; overdueGraceDays: number; maxConsecutiveAbsentDays: number; releaseSeatOnSuspend: boolean },
  ): Promise<AdminFinanceAutoSuspendRuleDomain> {
    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_auto_suspend_rules
        (id, library_id, branch_id, enabled, overdue_grace_days, max_consecutive_absent_days, release_seat_on_suspend, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, 0)
       ON CONFLICT (library_id, branch_id) WHERE deleted_at IS NULL
       DO UPDATE SET
         enabled = EXCLUDED.enabled,
         overdue_grace_days = EXCLUDED.overdue_grace_days,
         max_consecutive_absent_days = EXCLUDED.max_consecutive_absent_days,
         release_seat_on_suspend = EXCLUDED.release_seat_on_suspend,
         revision = admin_auto_suspend_rules.revision + 1,
         updated_at = CURRENT_TIMESTAMP
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, enabled,
                 overdue_grace_days, max_consecutive_absent_days, release_seat_on_suspend, updated_at`,
      [randomUUID(), input.libraryId, input.branchId, input.enabled, input.overdueGraceDays, input.maxConsecutiveAbsentDays, input.releaseSeatOnSuspend],
    )) as AutoSuspendRuleRow[];
    if (!rows[0]) throw new InternalServerErrorException('AUTO_SUSPEND_UPSERT_EMPTY_RESULT');
    return this.mapRuleRow(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Suspends overdue or absent active members according to enabled branch rule.
   */
  async executeAutoSuspend(manager: EntityManager, libraryId: string, branchId: string): Promise<number> {
    const { items } = await this.listByLibraryId(manager, libraryId, branchId, 1, 1);
    const rule = items[0];
    if (!rule || !rule.enabled) return 0;

    const updated = extractReturningRows(await manager.query(
      `UPDATE public.admin_members
       SET status = 'SUSPENDED',
           seat_id = CASE WHEN $5::boolean THEN NULL ELSE seat_id END,
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND branch_id = $2::uuid AND status = 'ACTIVE' AND deleted_at IS NULL
         AND (
           (due_fee_minor > 0 AND expiry_date < CURRENT_DATE - ($3::int * interval '1 day'))
           OR consecutive_absent_days >= $4::int
         )
       RETURNING id::text AS id`,
      [libraryId, branchId, rule.overdueGraceDays, rule.maxConsecutiveAbsentDays, rule.releaseSeatOnSuspend],
    )) as Array<{ id: string }>;

    return updated.length;
  }

  /**
   * [Scope: TENANT_DB] Lists currently suspended members owned by auto-suspend workflow.
   */
  async listSuspendedMembers(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    page = 1,
    limit = 50,
  ): Promise<{
    items: Array<{
      id: string;
      name: string;
      memberCode: string | null;
      phone: string | null;
      branchName: string | null;
      seatNumber: string | null;
      shiftName: string | null;
      duesAmount: number;
      daysOverdue: number;
      status: string;
      createdAt: string;
      updatedAt: string;
    }>;
    total: number;
  }> {
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.admin_members
        WHERE library_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid)
          AND status::text = 'SUSPENDED' AND deleted_at IS NULL`,
      [libraryId, branchId ?? null],
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
    const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
    const rows = (await manager.query(
      `SELECT m.id::text AS id, m.name, m.member_code, m.phone,
              b.name AS branch_name, s.seat_code AS seat_number, sh.name AS shift_name,
              m.due_fee_minor::text AS due_fee_minor,
              GREATEST(0, COALESCE((CURRENT_DATE - m.expiry_date)::int, 0), COALESCE(m.consecutive_absent_days, 0))::int AS days_overdue,
              m.status::text AS status, m.created_at, m.updated_at
         FROM public.admin_members m
         LEFT JOIN public.branches b ON b.id = m.branch_id AND b.library_id = m.library_id AND b.deleted_at IS NULL
         LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
         LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND ($2::uuid IS NULL OR m.branch_id = $2::uuid)
          AND m.status::text = 'SUSPENDED' AND m.deleted_at IS NULL
        ORDER BY m.updated_at DESC
        LIMIT $3 OFFSET $4`,
      [libraryId, branchId ?? null, safeLimit, offset],
    )) as Array<{
      id: string;
      name: string;
      member_code: string | null;
      phone: string | null;
      branch_name: string | null;
      seat_number: string | null;
      shift_name: string | null;
      due_fee_minor: string;
      days_overdue: number;
      status: string;
      created_at: Date | string;
      updated_at: Date | string;
    }>;

    return {
      total,
      items: rows.map((r) => ({
        id: r.id,
        name: r.name,
        memberCode: r.member_code,
        phone: r.phone,
        branchName: r.branch_name,
        seatNumber: r.seat_number,
        shiftName: r.shift_name,
        duesAmount: Math.round((Number(r.due_fee_minor ?? '0') || 0) / 100),
        daysOverdue: Number(r.days_overdue ?? 0),
        status: r.status,
        createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
        updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : String(r.updated_at),
      })),
    };
  }

  /**
   * [Scope: TENANT_DB] Restores a suspended member back to ACTIVE access.
   */
  async restoreSuspendedMember(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    branchId?: string,
  ): Promise<{ id: string; status: string } | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_members
       SET status = 'ACTIVE',
           consecutive_absent_days = 0,
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
       RETURNING id::text AS id, status::text AS status`,
      [libraryId, memberId, branchId ?? null],
    )) as Array<{ id: string; status: string }>;
    return rows[0] ?? null;
  }
}
