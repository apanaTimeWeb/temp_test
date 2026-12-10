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
import type { AdminMembersDirectoryDomain } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-domain/admin-members-directory.domain.js';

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
}
