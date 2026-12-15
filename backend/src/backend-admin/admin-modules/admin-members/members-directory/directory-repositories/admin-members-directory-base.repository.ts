// RESPONSIBILITY: Repository for TENANT_DB admin_members with plan/shift/seat/locker/enquiry coordination (Rule 7).
// FLOW: AdminMembersDirectoryRepository -> AdminMembersDirectoryRepositoryBase -> PostgreSQL (admin_members, branches, admin_seats, admin_lockers, admin_enquiries, ledger_entries)
// ARCHITECTURE-EXCEPTION: Rule 75 [base directory repository within 1.5x ceiling (<= 300 lines)] [2026-12-10]

import { randomInt, randomUUID } from 'node:crypto';

import { ConflictException, Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminMembersDirectoryMapper,
  type AdminMemberDbRow,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-mappers/admin-members-directory.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminMembersDirectoryDomain } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-domain/admin-members-directory.domain.js';

export abstract class AdminMembersDirectoryRepositoryBase {
  constructor(protected readonly mapper: AdminMembersDirectoryMapper) {}

  /**
   * [Scope: TENANT_DB] Lists members scoped to libraryId with optional branchId, status, search, and pagination.
   */
  async listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    status?: string,
    page = 1,
    limit = 25,
    search?: string,
  ): Promise<{ items: AdminMembersDirectoryDomain[]; total: number }> {
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      whereSql += ` AND m.branch_id = $${params.length}::uuid`;
    }
    if (status) {
      params.push(status);
      whereSql += ` AND m.status::text = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      whereSql += ` AND (m.name ILIKE $${idx} OR m.email ILIKE $${idx} OR m.phone ILIKE $${idx} OR COALESCE(m.member_code, '') ILIKE $${idx})`;
    }

    const countRows = (await manager.query(
      `SELECT COUNT(*)::text AS total FROM public.admin_members m${whereSql}`,
      params,
    )) as Array<{ total: string }>;
    const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
    const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
    const dataParams = [...params, safeLimit, offset];
    const limitIdx = dataParams.length - 1;
    const offsetIdx = dataParams.length;

    const rows = (await manager.query(
      `SELECT m.id::text AS id, m.library_id::text AS library_id, m.branch_id::text AS branch_id,
              b.name AS branch_name, m.master_user_id::text AS master_user_id, m.member_code,
              m.name, m.email, m.phone, m.plan_id::text AS plan_id, p.name AS plan_name,
              m.shift_id::text AS shift_id, sh.name AS shift_name,
              m.seat_id::text AS seat_id, st.seat_code AS seat_number,
              m.locker_id::text AS locker_id, lk.locker_code AS locker_number,
              m.enquiry_id::text AS enquiry_id, m.category, m.department,
              m.status, m.fee_status, m.join_date::text AS join_date, m.expiry_date::text AS expiry_date,
              m.total_paid_minor::text AS total_paid_minor, m.due_fee_minor::text AS due_fee_minor,
              m.currency, m.consecutive_absent_days, m.documents, m.created_at
       FROM public.admin_members m
       LEFT JOIN public.branches b ON b.id = m.branch_id AND b.library_id = m.library_id AND b.deleted_at IS NULL
       LEFT JOIN public.admin_membership_plans p ON p.id = m.plan_id AND p.library_id = m.library_id AND p.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_seats st ON st.id = m.seat_id AND st.library_id = m.library_id AND st.deleted_at IS NULL
       LEFT JOIN public.admin_lockers lk ON lk.id = m.locker_id AND lk.library_id = m.library_id AND lk.deleted_at IS NULL${whereSql}
       ORDER BY m.created_at DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      dataParams,
    )) as AdminMemberDbRow[];

    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
  }


  /**
   * [Scope: TENANT_DB] Finds a single member scoped to libraryId.
   */
  async findById(manager: EntityManager, libraryId: string, memberId: string, branchId?: string): Promise<AdminMembersDirectoryDomain | null> {
    const rows = (await manager.query(
      `SELECT m.id::text AS id, m.library_id::text AS library_id, m.branch_id::text AS branch_id,
              b.name AS branch_name, m.master_user_id::text AS master_user_id, m.member_code,
              m.name, m.email, m.phone, m.plan_id::text AS plan_id, p.name AS plan_name,
              m.shift_id::text AS shift_id, sh.name AS shift_name,
              m.seat_id::text AS seat_id, st.seat_code AS seat_number,
              m.locker_id::text AS locker_id, lk.locker_code AS locker_number,
              m.enquiry_id::text AS enquiry_id, m.category, m.department,
              m.status, m.fee_status, m.join_date::text AS join_date, m.expiry_date::text AS expiry_date,
              m.total_paid_minor::text AS total_paid_minor, m.due_fee_minor::text AS due_fee_minor,
              m.currency, m.consecutive_absent_days, m.documents, m.created_at
       FROM public.admin_members m
       LEFT JOIN public.branches b ON b.id = m.branch_id AND b.library_id = m.library_id AND b.deleted_at IS NULL
       LEFT JOIN public.admin_membership_plans p ON p.id = m.plan_id AND p.library_id = m.library_id AND p.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_seats st ON st.id = m.seat_id AND st.library_id = m.library_id AND st.deleted_at IS NULL
       LEFT JOIN public.admin_lockers lk ON lk.id = m.locker_id AND lk.library_id = m.library_id AND lk.deleted_at IS NULL
       WHERE m.library_id = $1::uuid AND m.id = $2::uuid AND ($3::uuid IS NULL OR m.branch_id = $3::uuid) AND m.deleted_at IS NULL
       LIMIT 1`,
      [libraryId, memberId, branchId ?? null],
    )) as AdminMemberDbRow[];
    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }


  /**
   * [Scope: TENANT_DB] Verifies branch exists for tenant.
   */
  async branchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }


  /**
   * [Scope: TENANT_DB] Enrolls a member and updates linked locker/enquiry rows when supplied.
   */
  async createMember(
    manager: EntityManager,
    input: {
      libraryId: string;
      branchId: string;
      name: string;
      email: string;
      phone: string;
      planId: string | null;
      shiftId: string | null;
      seatId: string | null;
      lockerId: string | null;
      enquiryId: string | null;
      category: string | null;
      department: string | null;
      joinDate: string;
      expiryDate: string;
      totalPaidMinor: number;
      dueFeeMinor: number;
      currency: string;
    },
  ): Promise<AdminMembersDirectoryDomain> {
    const memberId = randomUUID();
    const memberCode = `MEM-${randomInt(1000, 9999)}`;
    const feeStatus = input.dueFeeMinor > 0 ? 'DUE' : 'PAID';

    const rows = (await manager.query(
      `INSERT INTO public.admin_members
        (id, library_id, branch_id, member_code, name, email, phone, plan_id, shift_id, seat_id, locker_id, enquiry_id,
         category, department, status, fee_status, join_date, expiry_date, total_paid_minor, due_fee_minor, currency, consecutive_absent_days, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8::uuid, $9::uuid, $10::uuid, $11::uuid, $12::uuid,
               $13, $14, 'ACTIVE', $15, $16::date, $17::date, $18::bigint, $19::bigint, $20, 0, 0)
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                 master_user_id::text AS master_user_id, member_code, name, email, phone,
                 plan_id::text AS plan_id, shift_id::text AS shift_id, seat_id::text AS seat_id,
                 locker_id::text AS locker_id, enquiry_id::text AS enquiry_id, category, department,
                 status, fee_status, join_date::text AS join_date, expiry_date::text AS expiry_date,
                 total_paid_minor::text AS total_paid_minor, due_fee_minor::text AS due_fee_minor,
                 currency, consecutive_absent_days, created_at`,
      [
        memberId,
        input.libraryId,
        input.branchId,
        memberCode,
        input.name,
        input.email,
        input.phone,
        input.planId,
        input.shiftId,
        input.seatId,
        input.lockerId,
        input.enquiryId,
        input.category,
        input.department,
        feeStatus,
        input.joinDate,
        input.expiryDate,
        String(input.totalPaidMinor),
        String(input.dueFeeMinor),
        input.currency,
      ],
    )) as AdminMemberDbRow[];

    if (!rows[0]) throw new InternalServerErrorException('MEMBER_INSERT_EMPTY_RESULT');

    if (input.seatId) {
      const seatRows = extractReturningRows(await manager.query(
        `UPDATE public.admin_seats
         SET status = 'OCCUPIED', revision = revision + 1, updated_at = CURRENT_TIMESTAMP
         WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND status = 'FREE' AND deleted_at IS NULL
         RETURNING id::text AS id`,
        [input.libraryId, input.branchId, input.seatId],
      )) as Array<{ id: string }>;
      if (!seatRows[0]) {
        throw new ConflictException('MEMBERS.SEAT.UNAVAILABLE');
      }
    }

    if (input.lockerId) {
      const lockerRows = extractReturningRows(await manager.query(
        `UPDATE public.admin_lockers
         SET status = 'OCCUPIED', allotted_member_id = $4::uuid, allotted_date = CURRENT_DATE,
             expiry_date = $5::date, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
         WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND status = 'FREE' AND allotted_member_id IS NULL AND deleted_at IS NULL
         RETURNING id::text AS id`,
        [input.libraryId, input.branchId, input.lockerId, memberId, input.expiryDate],
      )) as Array<{ id: string }>;
      if (!lockerRows[0]) {
        throw new ConflictException('MEMBERS.LOCKER.UNAVAILABLE');
      }
    }

    if (input.enquiryId) {
      const enqRows = extractReturningRows(await manager.query(
        `UPDATE public.admin_enquiries
         SET status = 'CONVERTED', converted_member_id = $4::uuid, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
         WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND status <> 'CONVERTED' AND deleted_at IS NULL
         RETURNING id::text AS id`,
        [input.libraryId, input.branchId, input.enquiryId, memberId],
      )) as Array<{ id: string }>;
      if (!enqRows[0]) {
        throw new ConflictException('MEMBERS.ENQUIRY.CONVERSION_FAILED');
      }
    }

    if (BigInt(input.totalPaidMinor) > 0n) {
      const journalId = randomUUID();
      await manager.query(
        `INSERT INTO public.ledger_entries
          (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES
          ($1::uuid, $2::uuid, $3::uuid, 'CASH_RECEIPTS', 'DEBIT', $4::bigint, $5),
          ($6::uuid, $2::uuid, $3::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $4::bigint, $5)`,
        [randomUUID(), input.libraryId, journalId, String(input.totalPaidMinor), input.currency, randomUUID()],
      );
    }
    if (BigInt(input.dueFeeMinor) > 0n) {
      const journalId = randomUUID();
      await manager.query(
        `INSERT INTO public.ledger_entries
          (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES
          ($1::uuid, $2::uuid, $3::uuid, 'ACCOUNTS_RECEIVABLE', 'DEBIT', $4::bigint, $5),
          ($6::uuid, $2::uuid, $3::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $4::bigint, $5)`,
        [randomUUID(), input.libraryId, journalId, String(input.dueFeeMinor), input.currency, randomUUID()],
      );
    }

    return this.mapper.toDomain(rows[0]);
  }
}
