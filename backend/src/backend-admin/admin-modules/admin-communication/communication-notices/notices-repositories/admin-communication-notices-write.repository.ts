// RESPONSIBILITY: Parameterized write SQL queries for public.admin_notices, audit_logs, and outbox_events.
// FLOW: AdminCommunicationNoticesRepository -> write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { ADMIN_COMMUNICATION_NOTICES_OUTBOX_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-constants/admin-communication-notices.constants.js';

import { mapAdminNoticeRow } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-mappers/admin-communication-notices.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminCommunicationNoticeDomain } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-domain/admin-communication-notices.domain.js';
import type {
  AdminNoticeAuditLogInput,
  AdminNoticeBroadcastSqlRow,
  AdminNoticeCreateInput,
  AdminNoticeOutboxEventInput,
  AdminNoticeSqlRow,
  AdminNoticeUpdateInput,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-types/admin-communication-notices.types.js';

const BRANCH_NAME_RETURNING = `COALESCE((SELECT b.name FROM public.branches b WHERE b.id = public.admin_notices.branch_id AND b.library_id = public.admin_notices.library_id AND b.deleted_at IS NULL LIMIT 1), '') AS branch_name`;

const INSERT_NOTICE_SQL = `INSERT INTO public.admin_notices (
  library_id, branch_id, superadmin_notice_id, title, message, valid_till, priority, channels
) VALUES (
  $1::uuid, $2::uuid, $3::uuid, $4, $5, $6::date, $7::public.admin_notices_priority_enum, $8::jsonb
) RETURNING *, ${BRANCH_NAME_RETURNING}`;

export async function insertAdminNotice(
  manager: EntityManager,
  input: AdminNoticeCreateInput,
): Promise<AdminCommunicationNoticeDomain> {
  const rows = extractReturningRows(
    await manager.query(INSERT_NOTICE_SQL, [
      input.libraryId,
      input.branchId,
      input.superadminNoticeId,
      input.title,
      input.message,
      input.validTill,
      input.priority,
      JSON.stringify(input.channels),
    ]),
  ) as AdminNoticeSqlRow[];
  return mapAdminNoticeRow(rows[0]!);
}

export async function updateAdminNoticeRow(
  manager: EntityManager,
  input: AdminNoticeUpdateInput,
): Promise<AdminCommunicationNoticeDomain | null> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_notices
          SET branch_id = COALESCE($4::uuid, branch_id),
              title = COALESCE($5, title),
              message = COALESCE($6, message),
              valid_till = COALESCE($7::date, valid_till),
              priority = COALESCE($8::public.admin_notices_priority_enum, priority),
              channels = COALESCE($9::jsonb, channels),
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        RETURNING *, ${BRANCH_NAME_RETURNING}`,
      [
        input.libraryId,
        input.id,
        input.scopedBranchId ?? null,
        input.branchId ?? null,
        input.title ?? null,
        input.message ?? null,
        input.validTill ?? null,
        input.priority ?? null,
        input.channels ? JSON.stringify(input.channels) : null,
      ],
    ),
  ) as AdminNoticeSqlRow[];
  return rows[0] ? mapAdminNoticeRow(rows[0]) : null;
}

export async function touchNoticeForBroadcast(
  manager: EntityManager,
  libraryId: string,
  id: string,
  scopedBranchId?: string,
): Promise<AdminNoticeBroadcastSqlRow | null> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_notices
          SET revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        RETURNING id::text AS id, branch_id::text AS branch_id, title, channels, updated_at`,
      [libraryId, id, scopedBranchId ?? null],
    ),
  ) as AdminNoticeBroadcastSqlRow[];
  return rows[0] ?? null;
}

export async function softDeleteAdminNoticeRow(
  manager: EntityManager,
  libraryId: string,
  id: string,
  branchId?: string,
): Promise<{ id: string } | null> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_notices
          SET deleted_at = NOW(), updated_at = NOW(), revision = revision + 1
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        RETURNING id`,
      [libraryId, id, branchId ?? null],
    ),
  ) as Array<{ id: string }>;
  return rows[0] ? { id: rows[0].id } : null;
}

export async function insertNoticeAuditLog(manager: EntityManager, input: AdminNoticeAuditLogInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, library_id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, old_value, new_value
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'admin_notice', $6, $7::uuid, $8::jsonb, $9::jsonb)`,
    [randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation, input.resourceId, input.requestId, input.oldValue ? JSON.stringify(input.oldValue) : null, input.newValue ? JSON.stringify(input.newValue) : null],
  );
}

export async function insertNoticeOutboxEvent(manager: EntityManager, input: AdminNoticeOutboxEventInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
    [
      randomUUID(),
      randomUUID(),
      input.eventType,
      input.aggregateId,
      JSON.stringify(input.payload),
      ADMIN_COMMUNICATION_NOTICES_OUTBOX_SCHEMA_VERSION,
    ],
  );
}
