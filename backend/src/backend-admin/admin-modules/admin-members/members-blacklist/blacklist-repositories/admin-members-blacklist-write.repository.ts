// RESPONSIBILITY: Parameterized write SQL queries for admin_blacklist_entries, member status sync, audit_logs, and outbox_events.
// FLOW: AdminMembersBlacklistRepository -> write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { ADMIN_MEMBERS_BLACKLIST_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-constants/admin-members-blacklist.constants.js';
import { AdminMembersBlacklistTransactionFailedException } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-exceptions/admin-members-blacklist.exceptions.js';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { forfeitHeldDepositsForMember } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-repositories/admin-members-blacklist-deposit.helper.js';
import { mapBlacklistRow } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-mappers/admin-members-blacklist.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminMembersBlacklistDomain } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-domain/admin-members-blacklist.domain.js';
import type {
  BlacklistAuditLogInput,
  BlacklistCreateInput,
  BlacklistOutboxEventInput,
  BlacklistRevokeInput,
  BlacklistSqlRow,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-types/admin-members-blacklist.types.js';

const RETURNING_BLACKLIST_COLS = `
  id::text AS id, library_id::text AS library_id, member_id::text AS member_id,
  branch_id::text AS branch_id,
  (SELECT b.name FROM public.branches b WHERE b.id = public.admin_blacklist_entries.branch_id AND b.library_id = public.admin_blacklist_entries.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
  student_name, phone, reason, category::text AS category,
  ban_scope::text AS ban_scope, ban_duration::text AS ban_duration,
  blacklisted_by, blacklisted_on::text AS blacklisted_on, previous_seat, status::text AS status,
  ban_valid_until::text AS ban_valid_until, incident_date::text AS incident_date, incident_location, fir_ref_no,
  revoked_seat, revoked_locker, blocked_biometric, confiscated_deposit,
  incident_notes, pardon_reason, pardon_date::text AS pardon_date, pardoned_by, created_at`;

const TENANT_TODAY_SQL = `COALESCE((SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'UTC'))::date FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), CURRENT_DATE)`;

export async function insertBlacklistAndBlockMember(
  manager: EntityManager,
  input: BlacklistCreateInput,
): Promise<AdminMembersBlacklistDomain> {
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_blacklist_entries
         (id, library_id, member_id, branch_id, student_name, phone, reason, category, ban_scope, ban_duration,
          blacklisted_by, blacklisted_on, previous_seat, status, ban_valid_until, incident_date, incident_location,
          fir_ref_no, revoked_seat, revoked_locker, blocked_biometric, confiscated_deposit, incident_notes, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6, $7,
               $8::public.admin_blacklist_entries_category_enum,
               $9::public.admin_blacklist_entries_ban_scope_enum,
               $10::public.admin_blacklist_entries_ban_duration_enum,
               $11,
               COALESCE((SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'UTC'))::date FROM public.libraries l WHERE l.id = $2::uuid AND l.deleted_at IS NULL LIMIT 1), CURRENT_DATE),
               $12, 'BLACKLISTED'::public.admin_blacklist_entries_status_enum,
               $13::date, $14::date, $15, $16, $17, $18, $19, $20, $21, 0)
       RETURNING ${RETURNING_BLACKLIST_COLS}`,
      [
        randomUUID(), input.libraryId, input.memberId, input.branchId,
        input.studentName, input.phone, input.reason, input.category,
        input.banScope, input.banDuration, input.blacklistedBy, input.previousSeat,
        input.banValidUntil, input.incidentDate, input.incidentLocation, input.firRefNo,
        input.revokedSeat, input.revokedLocker, input.blockedBiometric, input.confiscatedDeposit,
        input.incidentNotes,
      ],
    ),
  ) as BlacklistSqlRow[];
  if (!rows[0]) throw new AdminMembersBlacklistTransactionFailedException();

  if (input.memberId) {
    const memberBranchScope = input.banScope === 'NETWORK_WIDE' ? null : input.branchId;
    const prevRows = (await manager.query(
      `SELECT seat_id::text AS seat_id FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL FOR UPDATE`,
      [input.libraryId, input.memberId, memberBranchScope],
    )) as Array<{ seat_id?: string | null }>;
    const prevSeatId = prevRows[0]?.seat_id ?? null;
    await manager.query(
      `UPDATE public.admin_members
          SET status = 'BLOCKED'::public.admin_members_status_enum,
              status_changed_at = CASE WHEN status::text IS DISTINCT FROM 'BLOCKED' THEN clock_timestamp() ELSE status_changed_at END,
              seat_id = CASE WHEN $3::boolean THEN NULL ELSE seat_id END,
              locker_id = CASE WHEN $4::boolean THEN NULL ELSE locker_id END,
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($5::uuid IS NULL OR branch_id = $5::uuid) AND deleted_at IS NULL`,
      [input.libraryId, input.memberId, input.revokedSeat, input.revokedLocker, memberBranchScope],
    );
    // Release physical seat/locker rows using pre-update seat_id (RETURNING after SET NULL would be NULL in PG).
    if (input.revokedSeat && prevSeatId) {
      await manager.query(
        `UPDATE public.admin_seats s SET status = 'FREE'::public.admin_seats_status_enum, revision = s.revision + 1, updated_at = CURRENT_TIMESTAMP
          WHERE s.library_id = $1::uuid AND s.status::text IN ('OCCUPIED', 'EXPIRING') AND s.deleted_at IS NULL AND s.id = $2::uuid
            AND NOT EXISTS (
              SELECT 1 FROM public.admin_members om
               WHERE om.library_id = s.library_id AND om.branch_id = s.branch_id AND om.seat_id = s.id
                 AND om.id <> $3::uuid AND om.status::text = 'ACTIVE' AND om.deleted_at IS NULL
            )`,
        [input.libraryId, prevSeatId, input.memberId],
      );
      await manager.query(
        `UPDATE public.manager_seat_allocation_history
            SET status = 'RELEASED'::public.manager_seat_allocation_history_status_enum,
                occupied_till = CASE WHEN (${TENANT_TODAY_SQL}) >= occupied_from THEN (${TENANT_TODAY_SQL}) ELSE NULL END,
                duration_days = CASE WHEN (${TENANT_TODAY_SQL}) >= occupied_from THEN GREATEST(0, ((${TENANT_TODAY_SQL}) - occupied_from)) ELSE 0 END,
                updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND member_id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND status::text = 'ACTIVE' AND deleted_at IS NULL`,
        [input.libraryId, input.memberId, memberBranchScope],
      );
    }
    if (input.revokedLocker) {
      // Preserve physical key_number when releasing a locker back to FREE.
      await manager.query(
        `UPDATE public.admin_lockers
            SET status = 'FREE'::public.admin_lockers_status_enum, allotted_member_id = NULL, allotted_by_staff_id = NULL,
                allotted_by_manager = NULL, allotted_date = NULL, expiry_date = NULL, seat_number = NULL,
                lost_key_reported = false, lost_key_fine_minor = 0, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND allotted_member_id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL`,
        [input.libraryId, input.memberId, memberBranchScope],
      );
    }
    if (input.confiscatedDeposit) {
      await forfeitHeldDepositsForMember(manager, input.libraryId, input.memberId, memberBranchScope);
    }
  }
  return mapBlacklistRow(rows[0]);
}

export async function revokeBlacklistAndRestoreMember(
  manager: EntityManager,
  libraryId: string,
  entryId: string,
  input: BlacklistRevokeInput,
  branchId?: string,
): Promise<AdminMembersBlacklistDomain | null> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_blacklist_entries
          SET status = 'REVOKED'::public.admin_blacklist_entries_status_enum,
              pardon_reason = $4,
              pardon_date = ${TENANT_TODAY_SQL},
              pardoned_by = $5,
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid)
          AND status::text <> 'REVOKED' AND deleted_at IS NULL
        RETURNING ${RETURNING_BLACKLIST_COLS}`,
      [libraryId, entryId, branchId ?? null, input.pardonReason, input.pardonedBy],
    ),
  ) as BlacklistSqlRow[];
  const updated = rows[0];
  if (!updated) return null;

  if (updated.member_id) {
    await manager.query(
      `UPDATE public.admin_members m
          SET status = (CASE WHEN m.expiry_date IS NOT NULL AND m.expiry_date < ${TENANT_TODAY_SQL} THEN 'EXPIRED' ELSE 'ACTIVE' END)::public.admin_members_status_enum,
              status_changed_at = clock_timestamp(),
              revision = m.revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE m.library_id = $1::uuid AND m.id = $2::uuid
          AND m.status::text = 'BLOCKED' AND m.deleted_at IS NULL
          AND NOT EXISTS (
            SELECT 1 FROM public.admin_blacklist_entries e2
             WHERE e2.library_id = $1::uuid
               AND e2.id <> $3::uuid AND e2.status::text = 'BLACKLISTED'
               AND e2.deleted_at IS NULL
               AND (e2.member_id = $2::uuid OR (
                 LENGTH(RIGHT(REGEXP_REPLACE(COALESCE(m.phone, ''), '\\D', '', 'g'), 10)) >= 7
                 AND RIGHT(REGEXP_REPLACE(COALESCE(e2.phone, ''), '\\D', '', 'g'), 10) = RIGHT(REGEXP_REPLACE(COALESCE(m.phone, ''), '\\D', '', 'g'), 10)
                 AND (e2.ban_scope::text = 'NETWORK_WIDE' OR e2.branch_id = m.branch_id)
               ))
          )`,
      [libraryId, updated.member_id, updated.id],
    );
  } else {
    const digits = (updated.phone ?? '').replace(/\D/g, '').slice(-10);
    if (digits.length >= 7) {
      await manager.query(
        `UPDATE public.admin_members m
            SET status = (CASE WHEN m.expiry_date IS NOT NULL AND m.expiry_date < ${TENANT_TODAY_SQL} THEN 'EXPIRED' ELSE 'ACTIVE' END)::public.admin_members_status_enum,
                status_changed_at = clock_timestamp(),
                revision = m.revision + 1,
                updated_at = CURRENT_TIMESTAMP
          WHERE m.library_id = $1::uuid
            AND ($3::uuid IS NULL OR m.branch_id = $3::uuid)
            AND RIGHT(REGEXP_REPLACE(COALESCE(m.phone, ''), '\\D', '', 'g'), 10) = $4
            AND m.status::text = 'BLOCKED' AND m.deleted_at IS NULL
            AND NOT EXISTS (
              SELECT 1 FROM public.admin_blacklist_entries e2
               WHERE e2.library_id = $1::uuid
                 AND e2.id <> $2::uuid AND e2.status::text = 'BLACKLISTED'
                 AND e2.deleted_at IS NULL
                 AND (e2.member_id = m.id OR (
                   RIGHT(REGEXP_REPLACE(COALESCE(e2.phone, ''), '\\D', '', 'g'), 10) = $4
                   AND (e2.ban_scope::text = 'NETWORK_WIDE' OR e2.branch_id = m.branch_id)
                 ))
            )`,
        [libraryId, updated.id, updated.ban_scope === 'NETWORK_WIDE' ? null : updated.branch_id, digits],
      );
    }
  }
  return mapBlacklistRow(updated);
}

export async function insertBlacklistAuditLog(manager: EntityManager, input: BlacklistAuditLogInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, library_id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, old_value, new_value
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'admin_blacklist_entry', $6, $7::uuid, $8::jsonb, $9::jsonb)`,
    [randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation, input.resourceId, input.requestId, input.oldValue ? JSON.stringify(input.oldValue) : null, input.newValue ? JSON.stringify(input.newValue) : null],
  );
}

export async function insertBlacklistOutboxEvent(manager: EntityManager, input: BlacklistOutboxEventInput): Promise<void> {
  const eventId = randomUUID();
  const libraryId = input.libraryId ?? (typeof input.payload.libraryId === 'string' ? input.payload.libraryId : null);
  const branchId = input.branchId ?? (typeof input.payload.branchId === 'string' ? input.payload.branchId : null);
  const actorId = input.actorId ?? (typeof input.payload.actorId === 'string' ? input.payload.actorId : null);
  const envelope = {
    ...input.payload,
    eventId,
    eventName: input.eventType,
    eventVersion: ADMIN_MEMBERS_BLACKLIST_EVENT_SCHEMA_VERSION,
    libraryId,
    tenantScope: { libraryId, branchId },
    aggregateId: input.aggregateId,
    occurredAt: new Date().toISOString(),
    correlationId: input.requestId ?? null,
    actorId,
  };
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
    [randomUUID(), eventId, input.eventType, input.aggregateId, JSON.stringify(envelope), ADMIN_MEMBERS_BLACKLIST_EVENT_SCHEMA_VERSION],
  );
}
