// RESPONSIBILITY: Repository for TENANT_DB admin_blacklist_entries (Rule 7).
// FLOW: AdminMembersBlacklistService -> AdminMembersBlacklistRepository -> PostgreSQL (admin_blacklist_entries, admin_members)

import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminMembersBlacklistMapper,
  type AdminBlacklistDbRow,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-mappers/admin-members-blacklist.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminMembersBlacklistDomain } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-domain/admin-members-blacklist.domain.js';

@Injectable()
export class AdminMembersBlacklistRepository {
  constructor(private readonly mapper: AdminMembersBlacklistMapper) {}

  /**
   * [Scope: TENANT_DB] Lists blacklist records for a tenant with pagination and filters.
   */
  async listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    status?: string,
    page = 1,
    limit = 25,
    search?: string,
  ): Promise<{ items: AdminMembersBlacklistDomain[]; total: number }> {
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE library_id = $1::uuid AND deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      whereSql += ` AND branch_id = $${params.length}::uuid`;
    }
    if (status) {
      params.push(status);
      whereSql += ` AND status = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      whereSql += ` AND (student_name ILIKE $${idx} OR phone ILIKE $${idx} OR reason ILIKE $${idx})`;
    }

    const countRows = (await manager.query(
      `SELECT COUNT(*)::text AS total FROM public.admin_blacklist_entries${whereSql}`,
      params,
    )) as Array<{ total: string }>;
    const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
    const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
    const dataParams = [...params, safeLimit, offset];
    const limitIdx = dataParams.length - 1;
    const offsetIdx = dataParams.length;

    const rows = (await manager.query(
      `SELECT id::text AS id, library_id::text AS library_id, member_id::text AS member_id, branch_id::text AS branch_id,
              student_name, phone, reason, category, ban_scope, ban_duration, blacklisted_by,
              blacklisted_on::text AS blacklisted_on, previous_seat, status, ban_valid_until::text AS ban_valid_until,
              incident_date::text AS incident_date, incident_location, fir_ref_no,
              revoked_seat, revoked_locker, blocked_biometric, confiscated_deposit, incident_notes, created_at
       FROM public.admin_blacklist_entries${whereSql}
       ORDER BY created_at DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      dataParams,
    )) as AdminBlacklistDbRow[];
    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
  }

  /**
   * [Scope: TENANT_DB] Creates a blacklist record and blocks the linked member if memberId is supplied.
   */
  async createBlacklistEntry(
    manager: EntityManager,
    input: {
      libraryId: string;
      memberId: string | null;
      branchId: string | null;
      studentName: string;
      phone: string;
      reason: string;
      category: string;
      banScope: string;
      banDuration: string;
      blacklistedBy: string;
      previousSeat: string | null;
      banValidUntil: string | null;
      incidentDate: string | null;
      incidentLocation: string | null;
      firRefNo: string | null;
      revokedSeat: boolean;
      revokedLocker: boolean;
      blockedBiometric: boolean;
      confiscatedDeposit: boolean;
      incidentNotes: string | null;
    },
  ): Promise<AdminMembersBlacklistDomain> {
    const rows = (await manager.query(
      `INSERT INTO public.admin_blacklist_entries
        (id, library_id, member_id, branch_id, student_name, phone, reason, category, ban_scope, ban_duration,
         blacklisted_by, blacklisted_on, previous_seat, status, ban_valid_until, incident_date, incident_location,
         fir_ref_no, revoked_seat, revoked_locker, blocked_biometric, confiscated_deposit, incident_notes, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6, $7, $8, $9, $10,
               $11, CURRENT_DATE, $12, 'BLACKLISTED', $13::date, $14::date, $15,
               $16, $17, $18, $19, $20, $21, 0)
       RETURNING id::text AS id, library_id::text AS library_id, member_id::text AS member_id, branch_id::text AS branch_id,
                 student_name, phone, reason, category, ban_scope, ban_duration, blacklisted_by,
                 blacklisted_on::text AS blacklisted_on, previous_seat, status, ban_valid_until::text AS ban_valid_until,
                 incident_date::text AS incident_date, incident_location, fir_ref_no,
                 revoked_seat, revoked_locker, blocked_biometric, confiscated_deposit, incident_notes, created_at`,
      [
        randomUUID(),
        input.libraryId,
        input.memberId,
        input.branchId,
        input.studentName,
        input.phone,
        input.reason,
        input.category,
        input.banScope,
        input.banDuration,
        input.blacklistedBy,
        input.previousSeat,
        input.banValidUntil,
        input.incidentDate,
        input.incidentLocation,
        input.firRefNo,
        input.revokedSeat,
        input.revokedLocker,
        input.blockedBiometric,
        input.confiscatedDeposit,
        input.incidentNotes,
      ],
    )) as AdminBlacklistDbRow[];

    if (!rows[0]) throw new InternalServerErrorException('BLACKLIST_INSERT_EMPTY_RESULT');

    if (input.memberId) {
      await manager.query(
        `UPDATE public.admin_members
         SET status = 'BLOCKED',
             seat_id = CASE WHEN $3::boolean THEN NULL ELSE seat_id END,
             locker_id = CASE WHEN $4::boolean THEN NULL ELSE locker_id END,
             revision = revision + 1,
             updated_at = CURRENT_TIMESTAMP
         WHERE library_id = $1::uuid AND id = $2::uuid AND ($5::uuid IS NULL OR branch_id = $5::uuid) AND deleted_at IS NULL`,
        [input.libraryId, input.memberId, input.revokedSeat, input.revokedLocker, input.branchId],
      );
    }

    return this.mapper.toDomain(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Revokes an active blacklist ban.
   */
  async revokeBlacklistEntry(manager: EntityManager, libraryId: string, entryId: string, branchId?: string): Promise<AdminMembersBlacklistDomain | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_blacklist_entries
       SET status = 'REVOKED', revision = revision + 1, updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
       RETURNING id::text AS id, library_id::text AS library_id, member_id::text AS member_id, branch_id::text AS branch_id,
                 student_name, phone, reason, category, ban_scope, ban_duration, blacklisted_by,
                 blacklisted_on::text AS blacklisted_on, previous_seat, status, ban_valid_until::text AS ban_valid_until,
                 incident_date::text AS incident_date, incident_location, fir_ref_no,
                 revoked_seat, revoked_locker, blocked_biometric, confiscated_deposit, incident_notes, created_at`,
      [libraryId, entryId, branchId ?? null],
    )) as AdminBlacklistDbRow[];

    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }
}
