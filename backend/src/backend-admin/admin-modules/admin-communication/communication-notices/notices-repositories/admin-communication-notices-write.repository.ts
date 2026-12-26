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

const BRANCH_NAME_RETURNING = `CASE WHEN public.admin_notices.branch_id IS NULL THEN 'All Branches' ELSE COALESCE((SELECT b.name FROM public.branches b WHERE b.id = public.admin_notices.branch_id AND b.library_id = public.admin_notices.library_id AND b.deleted_at IS NULL LIMIT 1), 'Archived Branch') END AS branch_name`;
const ADMIN_ROLE_PREDICATE = `COALESCE(target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb`;

const INSERT_NOTICE_SQL = `INSERT INTO public.admin_notices (
  library_id, branch_id, superadmin_notice_id, title, message, valid_till, priority, channels,
  created_by_id, updated_by_id, created_by_name, is_pinned, publish_at, published_at, status
) VALUES (
  $1::uuid, $2::uuid, $3::uuid, $4, $5, $6::date, $7::public.admin_notices_priority_enum, $8::jsonb,
  $9::uuid, $10::uuid, COALESCE(NULLIF(BTRIM($11), ''), (SELECT NULLIF(BTRIM(u.display_name), '') FROM public.users u WHERE u.id = $9::uuid AND u.deleted_at IS NULL LIMIT 1), 'Admin'), COALESCE($12::boolean, false), $13::timestamptz, $14::timestamptz, COALESCE(NULLIF(BTRIM($15), ''), 'PUBLISHED')
) RETURNING *, ${BRANCH_NAME_RETURNING}`;

export async function insertAdminNotice(
  manager: EntityManager,
  input: AdminNoticeCreateInput,
): Promise<AdminCommunicationNoticeDomain> {
  const rows = extractReturningRows(
    await manager.query(INSERT_NOTICE_SQL, [
      input.libraryId, input.branchId, input.superadminNoticeId, input.title, input.message,
      input.validTill, input.priority, JSON.stringify(input.channels),
      input.createdById ?? null, input.createdById ?? null, input.createdByName ?? null,
      input.isPinned ?? null, input.publishAt ?? null, input.publishedAt ?? null, input.status ?? null,
    ]),
  ) as AdminNoticeSqlRow[];
  return mapAdminNoticeRow(rows[0]!);
}

export async function updateAdminNoticeRow(
  manager: EntityManager,
  input: AdminNoticeUpdateInput,
): Promise<AdminCommunicationNoticeDomain | null> {
  const branchSetSql = input.setAllBranches ? 'branch_id = NULL' : 'branch_id = COALESCE($4::uuid, branch_id)';
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_notices
          SET ${branchSetSql},
              title = COALESCE($5, title),
              message = COALESCE($6, message),
              valid_till = COALESCE($7::date, valid_till),
              priority = COALESCE($8::public.admin_notices_priority_enum, priority),
              channels = COALESCE($9::jsonb, channels),
              updated_by_id = COALESCE($10::uuid, updated_by_id),
              is_pinned = COALESCE($11::boolean, is_pinned),
              publish_at = CASE WHEN $12::boolean THEN $13::timestamptz ELSE publish_at END,
              published_at = CASE WHEN $14::boolean THEN $15::timestamptz ELSE published_at END,
              status = COALESCE(NULLIF(BTRIM($16), ''), status),
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL AND ${ADMIN_ROLE_PREDICATE}
        RETURNING *, ${BRANCH_NAME_RETURNING}`,
      [
        input.libraryId, input.id, input.scopedBranchId ?? null, input.branchId ?? null,
        input.title ?? null, input.message ?? null, input.validTill ?? null, input.priority ?? null,
        input.channels ? JSON.stringify(input.channels) : null, input.updatedById ?? null,
        input.isPinned ?? null, input.publishAt !== undefined, input.publishAt ?? null,
        input.publishedAt !== undefined, input.publishedAt ?? null, input.status ?? null,
      ],
    ),
  ) as AdminNoticeSqlRow[];
  return rows[0] ? mapAdminNoticeRow(rows[0]) : null;
}

export async function recordAdminNoticeReadReceipt(
  manager: EntityManager,
  libraryId: string,
  noticeId: string,
  userId: string,
): Promise<{ alreadyRead: boolean; readAt: string | null }> {
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_notice_reads (library_id, notice_id, user_id, read_at)
       VALUES ($1::uuid, $2::uuid, $3::uuid, NOW())
       ON CONFLICT (notice_id, user_id) DO NOTHING
       RETURNING read_at`,
      [libraryId, noticeId, userId],
    ),
  ) as Array<{ read_at?: Date | string | null }>;
  if (!rows[0]) return { alreadyRead: true, readAt: null };
  const raw = rows[0].read_at;
  return { alreadyRead: false, readAt: raw instanceof Date ? raw.toISOString() : (raw ? String(raw) : null) };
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
          SET last_broadcast_at = NOW(), revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL AND ${ADMIN_ROLE_PREDICATE}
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
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL AND ${ADMIN_ROLE_PREDICATE}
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
