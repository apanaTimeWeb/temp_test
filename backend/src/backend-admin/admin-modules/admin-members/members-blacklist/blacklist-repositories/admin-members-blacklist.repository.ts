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
    let whereSql = ` WHERE bl.library_id = $1::uuid AND bl.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      whereSql += ` AND bl.branch_id = $${params.length}::uuid`;
    }
    if (status) {
      params.push(status);
      whereSql += ` AND bl.status = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      whereSql += ` AND (bl.student_name ILIKE $${idx} OR bl.phone ILIKE $${idx} OR bl.reason ILIKE $${idx} OR COALESCE(b.name, '') ILIKE $${idx})`;
    }

    const fromSql =
      ` FROM public.admin_blacklist_entries bl` +
      ` LEFT JOIN public.branches b ON b.id = bl.branch_id AND b.deleted_at IS NULL`;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::text AS total${fromSql}${whereSql}`,
      params,
    )) as Array<{ total: string }>;
    const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
    const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
    const dataParams = [...params, safeLimit, offset];
    const limitIdx = dataParams.length - 1;
    const offsetIdx = dataParams.length;

    const rows = (await manager.query(
      `SELECT bl.id::text AS id, bl.library_id::text AS library_id, bl.member_id::text AS member_id,
              bl.branch_id::text AS branch_id, b.name AS branch_name,
              bl.student_name, bl.phone, bl.reason, bl.category, bl.ban_scope, bl.ban_duration, bl.blacklisted_by,
              bl.blacklisted_on::text AS blacklisted_on, bl.previous_seat, bl.status, bl.ban_valid_until::text AS ban_valid_until,
              bl.incident_date::text AS incident_date, bl.incident_location, bl.fir_ref_no,
              bl.revoked_seat, bl.revoked_locker, bl.blocked_biometric, bl.confiscated_deposit, bl.incident_notes,
              bl.pardon_reason, bl.pardon_date::text AS pardon_date, bl.pardoned_by, bl.created_at${fromSql}${whereSql}
       ORDER BY bl.created_at DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      dataParams,
    )) as AdminBlacklistDbRow[];
    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
  }

  /**
   * [Scope: TENANT_DB] Creates a blacklist record and blocks the linked member if memberId or matching phone exists.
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
    let resolvedMemberId = input.memberId;
    if (!resolvedMemberId) {
      const normalizedDigits = input.phone.replace(/\D/g, '').slice(-10);
      if (normalizedDigits.length >= 7) {
        const matched = (await manager.query(
          `SELECT id::text AS id FROM public.admin_members
           WHERE library_id = $1::uuid AND deleted_at IS NULL
             AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\D', '', 'g'), 10) = $2
           LIMIT 1`,
          [input.libraryId, normalizedDigits],
        )) as Array<{ id: string }>;
        if (matched[0]?.id) resolvedMemberId = matched[0].id;
      }
    }

    const rows = (await manager.query(
      `INSERT INTO public.admin_blacklist_entries
        (id, library_id, member_id, branch_id, student_name, phone, reason, category, ban_scope, ban_duration,
         blacklisted_by, blacklisted_on, previous_seat, status, ban_valid_until, incident_date, incident_location,
         fir_ref_no, revoked_seat, revoked_locker, blocked_biometric, confiscated_deposit, incident_notes, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6, $7, $8, $9, $10,
               $11, CURRENT_DATE, $12, 'BLACKLISTED', $13::date, $14::date, $15,
               $16, $17, $18, $19, $20, $21, 0)
       RETURNING id::text AS id, library_id::text AS library_id, member_id::text AS member_id, branch_id::text AS branch_id,
                 (SELECT b.name FROM public.branches b WHERE b.id = branch_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
                 student_name, phone, reason, category, ban_scope, ban_duration, blacklisted_by,
                 blacklisted_on::text AS blacklisted_on, previous_seat, status, ban_valid_until::text AS ban_valid_until,
                 incident_date::text AS incident_date, incident_location, fir_ref_no,
                 revoked_seat, revoked_locker, blocked_biometric, confiscated_deposit, incident_notes,
                 pardon_reason, pardon_date::text AS pardon_date, pardoned_by, created_at`,
      [
        randomUUID(),
        input.libraryId,
        resolvedMemberId,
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

    if (resolvedMemberId) {
      await manager.query(
        `UPDATE public.admin_members
         SET status = 'BLOCKED',
             seat_id = CASE WHEN $3::boolean THEN NULL ELSE seat_id END,
             locker_id = CASE WHEN $4::boolean THEN NULL ELSE locker_id END,
             revision = revision + 1,
             updated_at = CURRENT_TIMESTAMP
         WHERE library_id = $1::uuid AND id = $2::uuid AND ($5::uuid IS NULL OR branch_id = $5::uuid) AND deleted_at IS NULL`,
        [input.libraryId, resolvedMemberId, input.revokedSeat, input.revokedLocker, input.branchId],
      );
    }

    return this.mapper.toDomain(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Revokes an active blacklist ban and restores linked member access if no active bans remain.
   */
  async revokeBlacklistEntry(
    manager: EntityManager,
    libraryId: string,
    entryId: string,
    branchId?: string,
    pardon?: { pardonReason?: string; pardonedBy?: string },
  ): Promise<AdminMembersBlacklistDomain | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_blacklist_entries
       SET status = 'REVOKED',
           pardon_reason = COALESCE($4, pardon_reason),
           pardon_date = CURRENT_DATE,
           pardoned_by = COALESCE($5, pardoned_by),
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
       RETURNING id::text AS id, library_id::text AS library_id, member_id::text AS member_id, branch_id::text AS branch_id,
                 (SELECT b.name FROM public.branches b WHERE b.id = branch_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
                 student_name, phone, reason, category, ban_scope, ban_duration, blacklisted_by,
                 blacklisted_on::text AS blacklisted_on, previous_seat, status, ban_valid_until::text AS ban_valid_until,
                 incident_date::text AS incident_date, incident_location, fir_ref_no,
                 revoked_seat, revoked_locker, blocked_biometric, confiscated_deposit, incident_notes,
                 pardon_reason, pardon_date::text AS pardon_date, pardoned_by, created_at`,
      [libraryId, entryId, branchId ?? null, pardon?.pardonReason ?? null, pardon?.pardonedBy ?? null],
    )) as AdminBlacklistDbRow[];

    const updated = rows[0];
    if (!updated) return null;

    if (updated.member_id) {
      await manager.query(
        `UPDATE public.admin_members m
         SET status = 'ACTIVE', revision = m.revision + 1, updated_at = CURRENT_TIMESTAMP
         WHERE m.library_id = $1::uuid AND m.id = $2::uuid AND m.status = 'BLOCKED' AND m.deleted_at IS NULL
           AND NOT EXISTS (
             SELECT 1 FROM public.admin_blacklist_entries e2
             WHERE e2.library_id = $1::uuid AND e2.member_id = $2::uuid AND e2.id <> $3::uuid
               AND e2.status = 'BLACKLISTED' AND e2.deleted_at IS NULL
           )`,
        [libraryId, updated.member_id, updated.id],
      );
    }

    return this.mapper.toDomain(updated);
  }
}
