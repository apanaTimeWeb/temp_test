// RESPONSIBILITY: Repository for TENANT_DB admin_members with plan/shift/seat/locker/enquiry coordination (Rule 7).
// FLOW: AdminMembersDirectoryService -> AdminMembersDirectoryRepository -> PostgreSQL (admin_members)

import { randomInt, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminMembersDirectoryMapper,
  type AdminMemberDbRow,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-mappers/admin-members-directory.mapper.js';
import { AdminMembersDirectoryRepositoryBase } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-base.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminMembersDirectoryDomain,
  AdminMemberLedgerDomain,
  AdminMemberWaiverDomain,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-domain/admin-members-directory.domain.js';

@Injectable()
export class AdminMembersDirectoryRepository extends AdminMembersDirectoryRepositoryBase {
  constructor(mapper: AdminMembersDirectoryMapper) {
    super(mapper);
  }

  /**
   * [Scope: TENANT_DB] Updates member profile, status, or resource allocations.
   */
  async updateMember(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    patch: {
      name?: string;
      phone?: string;
      planId?: string;
      shiftId?: string;
      seatId?: string;
      lockerId?: string;
      status?: string;
      feeStatus?: string;
      expiryDate?: string;
      category?: string;
      department?: string;
    },
    branchId?: string,
  ): Promise<AdminMembersDirectoryDomain | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_members
       SET name = COALESCE($3, name),
           phone = COALESCE($4, phone),
           plan_id = COALESCE($5::uuid, plan_id),
           shift_id = COALESCE($6::uuid, shift_id),
           seat_id = COALESCE($7::uuid, seat_id),
           locker_id = COALESCE($8::uuid, locker_id),
           status = COALESCE($9, status),
           fee_status = COALESCE($10, fee_status),
           expiry_date = COALESCE($11::date, expiry_date),
           category = COALESCE($12, category),
           department = COALESCE($13, department),
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($14::uuid IS NULL OR branch_id = $14::uuid) AND deleted_at IS NULL
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                 master_user_id::text AS master_user_id, member_code, name, email, phone,
                 plan_id::text AS plan_id, shift_id::text AS shift_id, seat_id::text AS seat_id,
                 locker_id::text AS locker_id, enquiry_id::text AS enquiry_id, category, department,
                 status, fee_status, join_date::text AS join_date, expiry_date::text AS expiry_date,
                 total_paid_minor::text AS total_paid_minor, due_fee_minor::text AS due_fee_minor,
                 currency, consecutive_absent_days, created_at`,
      [
        libraryId,
        memberId,
        patch.name ?? null,
        patch.phone ?? null,
        patch.planId ?? null,
        patch.shiftId ?? null,
        patch.seatId ?? null,
        patch.lockerId ?? null,
        patch.status ?? null,
        patch.feeStatus ?? null,
        patch.expiryDate ?? null,
        patch.category ?? null,
        patch.department ?? null,
        branchId ?? null,
      ],
    )) as AdminMemberDbRow[];

    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }


  /**
   * [Scope: TENANT_DB] Soft-deletes a member scoped to libraryId.
   */
  async softDeleteMember(manager: EntityManager, libraryId: string, memberId: string, branchId?: string): Promise<boolean> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_members
       SET deleted_at = clock_timestamp(), updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
       RETURNING id::text AS id`,
      [libraryId, memberId, branchId ?? null],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }

  async getMemberLedger(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    branchId?: string,
  ): Promise<AdminMemberLedgerDomain | null> {
    const member = await this.findById(manager, libraryId, memberId, branchId);
    if (!member) return null;

    const payments = (await manager
      .query(
        `SELECT id::text AS id, receipt_number, payment_date::text AS payment_date,
                amount_minor::text AS amount_minor, late_fee_minor::text AS late_fee_minor,
                currency, mode, txn_id, status, remark
           FROM public.admin_payments
          WHERE library_id = $1::uuid AND member_id = $2::uuid AND deleted_at IS NULL
          ORDER BY payment_date DESC, created_at DESC
          LIMIT 50`,
        [libraryId, memberId],
      )
      .catch(() => [])) as Array<{
      id: string;
      receipt_number: string;
      payment_date: string;
      amount_minor: string;
      late_fee_minor: string;
      currency: string;
      mode: string;
      txn_id: string | null;
      status: string;
      remark: string | null;
    }>;

    const incidents = (await manager
      .query(
        `SELECT id::text AS id, COALESCE(created_at, now())::text AS occurred_at,
                COALESCE(reason, 'Blacklist / Discipline Flag') AS reason, status
           FROM public.admin_blacklist_entries
          WHERE library_id = $1::uuid AND member_id = $2::uuid AND deleted_at IS NULL
          ORDER BY created_at DESC
          LIMIT 25`,
        [libraryId, memberId],
      )
      .catch(() => [])) as Array<{ id: string; occurred_at: string; reason: string; status: string }>;

    const auditRows = (await manager
      .query(
        `SELECT id::text AS id, operation, outcome, detail, occurred_at::text AS occurred_at
           FROM public.audit_logs
          WHERE library_id = $1::uuid AND resource_id = $2::text
          ORDER BY occurred_at DESC
          LIMIT 30`,
        [libraryId, memberId],
      )
      .catch(() => [])) as Array<{ id: string; operation: string; outcome: string; detail: string | null; occurred_at: string }>;

    const waivers = (await manager
      .query(
        `SELECT id::text AS id, receipt_number, granted_at::date::text AS granted_date,
                category, amount_minor::text AS amount_minor, currency, reason, status
           FROM public.admin_member_waivers
          WHERE library_id = $1::uuid AND member_id = $2::uuid AND deleted_at IS NULL
          ORDER BY granted_at DESC
          LIMIT 50`,
        [libraryId, memberId],
      )
      .catch(() => [])) as Array<{
      id: string;
      receipt_number: string;
      granted_date: string;
      category: string;
      amount_minor: string;
      currency: string;
      reason: string;
      status: string;
    }>;

    return {
      memberId: member.id,
      totalPaidMinor: member.totalPaidMinor,
      dueFeeMinor: member.dueFeeMinor,
      currency: member.currency,
      payments: payments.map((p) => ({
        id: p.id,
        receiptNumber: p.receipt_number,
        date: p.payment_date,
        amountMinor: p.amount_minor,
        lateFeeMinor: p.late_fee_minor,
        currency: p.currency,
        mode: p.mode,
        ref: p.txn_id,
        status: p.status,
        remark: p.remark,
      })),
      waivers: waivers.map((w) => ({
        id: w.id,
        receiptNumber: w.receipt_number,
        date: w.granted_date,
        category: w.category,
        amountMinor: w.amount_minor,
        currency: w.currency,
        reason: w.reason,
        status: w.status,
      })),
      incidents: incidents.map((inc) => ({
        id: inc.id,
        occurredAt: inc.occurred_at,
        item: 'Membership Conduct / Compliance',
        reason: inc.reason,
        status: inc.status,
      })),
      activities: auditRows.map((a) => ({
        id: a.id,
        occurredAt: a.occurred_at,
        category: a.operation.toLowerCase().includes('pay') ? ('billing' as const) : ('admin' as const),
        title: a.operation,
        description: a.detail ?? `${a.operation} (${a.outcome})`,
      })),
    };
  }

  async grantMemberWaiver(
    manager: EntityManager,
    input: {
      libraryId: string;
      memberId: string;
      branchId?: string;
      category: string;
      amountMinor: number;
      reason: string;
    },
  ): Promise<AdminMemberWaiverDomain | null> {
    const member = await this.findById(manager, input.libraryId, input.memberId, input.branchId);
    if (!member) return null;

    const waiverId = randomUUID();
    const receiptNumber = `WAV-${new Date().getUTCFullYear()}-${randomInt(1000, 9999)}`;
    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_member_waivers
        (id, library_id, branch_id, member_id, receipt_number, category, amount_minor, currency, reason, status)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6, $7::bigint, $8, $9, 'APPROVED')
       RETURNING id::text AS id, receipt_number, granted_at::date::text AS granted_date,
                 category, amount_minor::text AS amount_minor, currency, reason, status`,
      [waiverId, input.libraryId, member.branchId, member.id, receiptNumber, input.category, String(input.amountMinor), member.currency, input.reason],
    )) as Array<{
      id: string;
      receipt_number: string;
      granted_date: string;
      category: string;
      amount_minor: string;
      currency: string;
      reason: string;
      status: string;
    }>;

    await manager.query(
      `UPDATE public.admin_members
       SET due_fee_minor = GREATEST(0, due_fee_minor - $3::bigint),
           fee_status = (CASE WHEN GREATEST(0, due_fee_minor - $3::bigint) = 0 THEN 'PAID' ELSE 'DUE' END)::public.admin_members_fee_status_enum,
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [input.libraryId, member.id, String(input.amountMinor)],
    );

    const journalId = randomUUID();
    await manager.query(
      `INSERT INTO public.ledger_entries
        (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES
        ($1::uuid, $2::uuid, $3::uuid, 'FEE_WAIVER_CONCESSION', 'DEBIT', $4::bigint, $5),
        ($6::uuid, $2::uuid, $3::uuid, 'ACCOUNTS_RECEIVABLE', 'CREDIT', $4::bigint, $5)`,
      [randomUUID(), input.libraryId, journalId, String(input.amountMinor), member.currency, randomUUID()],
    );

    const inserted = rows[0];
    return inserted
      ? {
          id: inserted.id,
          receiptNumber: inserted.receipt_number,
          date: inserted.granted_date,
          category: inserted.category,
          amountMinor: inserted.amount_minor,
          currency: inserted.currency,
          reason: inserted.reason,
          status: inserted.status,
        }
      : null;
  }

  /**
   * [Scope: TENANT_DB] Lists live plans, shifts, free seats, and free lockers for member enrollment/editing.
   */
  async listOptions(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<{
    plans: Array<{ id: string; name: string; priceMinor: string; durationDays: number }>;
    shifts: Array<{ id: string; name: string; startTime: string; endTime: string }>;
    seats: Array<{ id: string; seatCode: string }>;
    lockers: Array<{ id: string; lockerCode: string }>;
  }> {
    const branchParams = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND branch_id = $2::uuid' : '';
    const planBranchClause = branchId
      ? ` AND (branch_applicability IS NULL OR UPPER(branch_applicability) = 'ALL' OR branch_applicability ILIKE '%' || $2 || '%')`
      : '';

    const plans = (await manager.query(
      `SELECT id::text AS id, name, price_minor::text AS "priceMinor", duration_days AS "durationDays"
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND status = 'ACTIVE' AND deleted_at IS NULL${planBranchClause}
        ORDER BY duration_days ASC, name ASC
        LIMIT 100`,
      branchParams,
    )) as Array<{ id: string; name: string; priceMinor: string; durationDays: number }>;

    const shifts = (await manager.query(
      `SELECT id::text AS id, name, start_time AS "startTime", end_time AS "endTime"
         FROM public.admin_shifts
        WHERE library_id = $1::uuid${branchClause} AND active = true AND deleted_at IS NULL
        ORDER BY start_time ASC, name ASC
        LIMIT 100`,
      branchParams,
    )) as Array<{ id: string; name: string; startTime: string; endTime: string }>;

    const seats = (await manager.query(
      `SELECT id::text AS id, seat_code AS "seatCode"
         FROM public.admin_seats
        WHERE library_id = $1::uuid${branchClause} AND status = 'FREE' AND deleted_at IS NULL
        ORDER BY seat_code ASC
        LIMIT 500`,
      branchParams,
    )) as Array<{ id: string; seatCode: string }>;

    const lockers = (await manager.query(
      `SELECT id::text AS id, locker_code AS "lockerCode"
         FROM public.admin_lockers
        WHERE library_id = $1::uuid${branchClause} AND status = 'FREE' AND deleted_at IS NULL
        ORDER BY locker_code ASC
        LIMIT 500`,
      branchParams,
    )) as Array<{ id: string; lockerCode: string }>;

    return { plans, shifts, seats, lockers };
  }
}
