// RESPONSIBILITY: Repository for TENANT_DB admin_members with plan/shift/seat/locker/enquiry coordination (Rule 7).
import { Injectable } from '@nestjs/common';
import { randomInt, randomUUID } from 'node:crypto';
import type { EntityManager } from 'typeorm';
import type { AdminMembersDirectoryDomain } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-domain/admin-members-directory.domain.js';
import {
  AdminMembersDirectoryMapper,
  type AdminMemberDbRow,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-mappers/admin-members-directory.mapper.js';

@Injectable()
export class AdminMembersDirectoryRepository {
  constructor(private readonly mapper: AdminMembersDirectoryMapper) {}

  /**
   * [Scope: TENANT_DB] Lists members scoped to gymId with optional branchId and status filter.
   */
  async listByGymId(
    manager: EntityManager,
    gymId: string,
    branchId?: string,
    status?: string,
  ): Promise<AdminMembersDirectoryDomain[]> {
    const rows = (await manager.query(
      `SELECT id::text AS id, gym_id::text AS gym_id, branch_id::text AS branch_id,
              master_user_id::text AS master_user_id, member_code, name, email, phone,
              plan_id::text AS plan_id, shift_id::text AS shift_id, seat_id::text AS seat_id,
              locker_id::text AS locker_id, enquiry_id::text AS enquiry_id, category, department,
              status, fee_status, join_date::text AS join_date, expiry_date::text AS expiry_date,
              total_paid_minor::text AS total_paid_minor, due_fee_minor::text AS due_fee_minor,
              currency, consecutive_absent_days, created_at
       FROM public.admin_members
       WHERE gym_id = $1::uuid
         AND ($2::uuid IS NULL OR branch_id = $2::uuid)
         AND ($3::text IS NULL OR status = $3)
         AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 500`,
      [gymId, branchId ?? null, status ?? null],
    )) as AdminMemberDbRow[];

    return rows.map((r) => this.mapper.toDomain(r));
  }

  /**
   * [Scope: TENANT_DB] Finds a single member scoped to gymId.
   */
  async findById(manager: EntityManager, gymId: string, memberId: string): Promise<AdminMembersDirectoryDomain | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, gym_id::text AS gym_id, branch_id::text AS branch_id,
              master_user_id::text AS master_user_id, member_code, name, email, phone,
              plan_id::text AS plan_id, shift_id::text AS shift_id, seat_id::text AS seat_id,
              locker_id::text AS locker_id, enquiry_id::text AS enquiry_id, category, department,
              status, fee_status, join_date::text AS join_date, expiry_date::text AS expiry_date,
              total_paid_minor::text AS total_paid_minor, due_fee_minor::text AS due_fee_minor,
              currency, consecutive_absent_days, created_at
       FROM public.admin_members
       WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
       LIMIT 1`,
      [gymId, memberId],
    )) as AdminMemberDbRow[];
    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }

  /**
   * [Scope: TENANT_DB] Verifies branch exists for tenant.
   */
  async branchExists(manager: EntityManager, gymId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.branches WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [gymId, branchId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Enrolls a member and updates linked locker/enquiry rows when supplied.
   */
  async createMember(
    manager: EntityManager,
    input: {
      gymId: string;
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
        (id, gym_id, branch_id, member_code, name, email, phone, plan_id, shift_id, seat_id, locker_id, enquiry_id,
         category, department, status, fee_status, join_date, expiry_date, total_paid_minor, due_fee_minor, currency, consecutive_absent_days, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8::uuid, $9::uuid, $10::uuid, $11::uuid, $12::uuid,
               $13, $14, 'ACTIVE', $15, $16::date, $17::date, $18::bigint, $19::bigint, $20, 0, 0)
       RETURNING id::text AS id, gym_id::text AS gym_id, branch_id::text AS branch_id,
                 master_user_id::text AS master_user_id, member_code, name, email, phone,
                 plan_id::text AS plan_id, shift_id::text AS shift_id, seat_id::text AS seat_id,
                 locker_id::text AS locker_id, enquiry_id::text AS enquiry_id, category, department,
                 status, fee_status, join_date::text AS join_date, expiry_date::text AS expiry_date,
                 total_paid_minor::text AS total_paid_minor, due_fee_minor::text AS due_fee_minor,
                 currency, consecutive_absent_days, created_at`,
      [
        memberId,
        input.gymId,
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

    if (!rows[0]) throw new Error('MEMBER_INSERT_EMPTY_RESULT');

    if (input.seatId) {
      await manager.query(
        `UPDATE public.admin_seats
         SET status = 'OCCUPIED', revision = revision + 1, updated_at = CURRENT_TIMESTAMP
         WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [input.gymId, input.seatId],
      );
    }

    if (input.lockerId) {
      await manager.query(
        `UPDATE public.admin_lockers
         SET status = 'OCCUPIED', allotted_member_id = $3::uuid, allotted_date = CURRENT_DATE,
             expiry_date = $4::date, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
         WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [input.gymId, input.lockerId, memberId, input.expiryDate],
      );
    }

    if (input.enquiryId) {
      await manager.query(
        `UPDATE public.admin_enquiries
         SET status = 'CONVERTED', converted_member_id = $3::uuid, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
         WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [input.gymId, input.enquiryId, memberId],
      );
    }

    return this.mapper.toDomain(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Updates member profile, status, or resource allocations.
   */
  async updateMember(
    manager: EntityManager,
    gymId: string,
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
  ): Promise<AdminMembersDirectoryDomain | null> {
    const rows = (await manager.query(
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
       WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
       RETURNING id::text AS id, gym_id::text AS gym_id, branch_id::text AS branch_id,
                 master_user_id::text AS master_user_id, member_code, name, email, phone,
                 plan_id::text AS plan_id, shift_id::text AS shift_id, seat_id::text AS seat_id,
                 locker_id::text AS locker_id, enquiry_id::text AS enquiry_id, category, department,
                 status, fee_status, join_date::text AS join_date, expiry_date::text AS expiry_date,
                 total_paid_minor::text AS total_paid_minor, due_fee_minor::text AS due_fee_minor,
                 currency, consecutive_absent_days, created_at`,
      [
        gymId,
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
      ],
    )) as AdminMemberDbRow[];

    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }

  /**
   * [Scope: TENANT_DB] Soft-deletes a member scoped to gymId.
   */
  async softDeleteMember(manager: EntityManager, gymId: string, memberId: string): Promise<boolean> {
    const rows = (await manager.query(
      `UPDATE public.admin_members
       SET deleted_at = clock_timestamp(), updated_at = CURRENT_TIMESTAMP
       WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
       RETURNING id::text AS id`,
      [gymId, memberId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }
}
