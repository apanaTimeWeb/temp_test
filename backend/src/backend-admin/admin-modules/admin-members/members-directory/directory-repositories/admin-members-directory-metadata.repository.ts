// RESPONSIBILITY: Parameterized SQL repository for admin_member_metadata_options and admin_member_renewal_reminders (AD-U17-B14).
// FLOW: AdminMembersDirectoryMetadataService -> AdminMembersDirectoryMetadataRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';
import { insertMemberAuditLog } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-write.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  MemberMetadataKind,
  MemberReminderChannel,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-dto/admin-members-directory-metadata.dto.js';
import type { MemberAuditLogInput } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types.js';

export interface AdminMemberMetadataOptionItem {
  readonly id: string;
  readonly kind: MemberMetadataKind;
  readonly value: string;
  readonly createdAt: string;
}

export interface AdminMemberRenewalReminderItem {
  readonly id: string;
  readonly memberId: string;
  readonly branchId: string | null;
  readonly remindedAt: string;
  readonly channel: MemberReminderChannel;
}

interface MetadataOptionSqlRow {
  readonly id: string;
  readonly kind: MemberMetadataKind;
  readonly value: string;
  readonly created_at: Date | string;
}

interface RenewalReminderSqlRow {
  readonly id: string;
  readonly member_id: string;
  readonly branch_id: string | null;
  readonly reminded_at: Date | string;
  readonly channel: MemberReminderChannel;
}

const toIso = (val: Date | string): string => (val instanceof Date ? val.toISOString() : String(val));

const mapOptionRow = (r: MetadataOptionSqlRow): AdminMemberMetadataOptionItem => ({
  id: r.id, kind: r.kind, value: r.value, createdAt: toIso(r.created_at),
});

const mapReminderRow = (r: RenewalReminderSqlRow): AdminMemberRenewalReminderItem => ({
  id: r.id, memberId: r.member_id, branchId: r.branch_id ?? null, remindedAt: toIso(r.reminded_at), channel: r.channel,
});

@Injectable()
export class AdminMembersDirectoryMetadataRepository {
  /** Lists non-deleted metadata options scoped to libraryId and optional kind. */
  async listMetadataOptions(manager: EntityManager, libraryId: string, kind?: MemberMetadataKind): Promise<AdminMemberMetadataOptionItem[]> {
    const rows = (await manager.query(
      `SELECT id::text AS id, kind, value, created_at
         FROM public.admin_member_metadata_options
        WHERE library_id = $1::uuid AND ($2::varchar IS NULL OR kind = $2::varchar) AND deleted_at IS NULL
        ORDER BY kind ASC, LOWER(value) ASC, id ASC`,
      [libraryId, kind ?? null],
    )) as MetadataOptionSqlRow[];
    return rows.map(mapOptionRow);
  }

  /** Checks case-insensitive active duplicate for (library_id, kind, value). */
  async metadataOptionExistsCi(manager: EntityManager, libraryId: string, kind: MemberMetadataKind, value: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.admin_member_metadata_options
        WHERE library_id = $1::uuid AND kind = $2::varchar AND LOWER(value) = LOWER($3::varchar) AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, kind, value],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }

  /** Inserts a new metadata option row. */
  async createMetadataOption(manager: EntityManager, libraryId: string, kind: MemberMetadataKind, value: string): Promise<AdminMemberMetadataOptionItem | null> {
    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_member_metadata_options (id, library_id, kind, value)
       VALUES ($1::uuid, $2::uuid, $3::varchar, $4::varchar)
       RETURNING id::text AS id, kind, value, created_at`,
      [randomUUID(), libraryId, kind, value],
    )) as MetadataOptionSqlRow[];
    return rows[0] ? mapOptionRow(rows[0]) : null;
  }

  /** Soft-deletes a metadata option scoped to libraryId. */
  async softDeleteMetadataOption(manager: EntityManager, libraryId: string, optionId: string): Promise<{ id: string; kind: MemberMetadataKind; value: string } | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_member_metadata_options SET deleted_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING id::text AS id, kind, value`,
      [libraryId, optionId],
    )) as Array<{ id: string; kind: MemberMetadataKind; value: string }>;
    return rows[0] ?? null;
  }

  /** Lists renewal reminders ordered by reminded_at DESC, capped at 500. */
  async listRenewalReminders(manager: EntityManager, libraryId: string, branchId?: string): Promise<AdminMemberRenewalReminderItem[]> {
    const rows = (await manager.query(
      `SELECT id::text AS id, member_id::text AS member_id, branch_id::text AS branch_id, reminded_at, channel
         FROM public.admin_member_renewal_reminders
        WHERE library_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid)
        ORDER BY reminded_at DESC, id DESC LIMIT 500`,
      [libraryId, branchId ?? null],
    )) as RenewalReminderSqlRow[];
    return rows.map(mapReminderRow);
  }

  /** Verifies member exists in library (and optional branch) and returns its branch_id. */
  async findActiveMemberScope(manager: EntityManager, libraryId: string, memberId: string, branchId?: string): Promise<{ id: string; branchId: string } | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS branch_id FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, memberId, branchId ?? null],
    )) as Array<{ id: string; branch_id: string }>;
    return rows[0] ? { id: rows[0].id, branchId: rows[0].branch_id } : null;
  }

  /** Inserts a renewal reminder row for an existing member. */
  async createRenewalReminder(
    manager: EntityManager,
    input: { libraryId: string; branchId: string; memberId: string; remindedBy: string; channel: MemberReminderChannel },
  ): Promise<AdminMemberRenewalReminderItem | null> {
    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_member_renewal_reminders (id, library_id, branch_id, member_id, reminded_by, channel)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::varchar)
       RETURNING id::text AS id, member_id::text AS member_id, branch_id::text AS branch_id, reminded_at, channel`,
      [randomUUID(), input.libraryId, input.branchId, input.memberId, input.remindedBy, input.channel],
    )) as RenewalReminderSqlRow[];
    return rows[0] ? mapReminderRow(rows[0]) : null;
  }

  /** Writes an audit log record within the active transaction. */
  writeAuditLog(manager: EntityManager, input: MemberAuditLogInput): Promise<void> {
    return insertMemberAuditLog(manager, input);
  }
}
