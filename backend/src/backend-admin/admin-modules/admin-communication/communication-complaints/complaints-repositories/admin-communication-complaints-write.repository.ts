// RESPONSIBILITY: Parameterized write SQL queries with qualified RETURNING subqueries, tenant-tz dates, audit_logs, and outbox_events.
// FLOW: AdminCommunicationComplaintsRepository -> write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  ADMIN_COMMUNICATION_COMPLAINTS_DEFAULT_TIMEZONE,
  ADMIN_COMMUNICATION_COMPLAINTS_OUTBOX_SCHEMA_VERSION,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-constants/admin-communication-complaints.constants.js';
import { mapAdminComplaintRow } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-mappers/admin-communication-complaints.mapper.js';
import { AdminComplaintStatus } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-repositories/admin-communication-complaints-complaint.entity.js';

import type { EntityManager } from 'typeorm';
import type { AdminCommunicationComplaintDomain } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-domain/admin-communication-complaints.domain.js';
import type {
  AdminComplaintAuditLogInput,
  AdminComplaintCreateInput,
  AdminComplaintOutboxEventInput,
  AdminComplaintSqlRow,
  AdminComplaintUpdateStatusInput,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-types/admin-communication-complaints.types.js';

const BRANCH_NAME_RETURNING = `COALESCE((SELECT b.name FROM public.branches b WHERE b.id = public.admin_complaints.branch_id AND b.library_id = public.admin_complaints.library_id AND b.deleted_at IS NULL LIMIT 1), '') AS branch_name`;

const INSERT_COMPLAINT_SQL = `INSERT INTO public.admin_complaints (
  library_id, branch_id, member_id, anonymous, subject, description,
  status, priority, category, seat_number, student_name, student_phone
) VALUES (
  $1::uuid, $2::uuid, $3::uuid, $4, $5, $6,
  'OPEN'::public.admin_complaints_status_enum, $7::public.admin_complaints_priority_enum, $8, $9, $10, $11
) RETURNING *, ${BRANCH_NAME_RETURNING}`;

export async function insertAdminComplaint(
  manager: EntityManager,
  input: AdminComplaintCreateInput,
): Promise<AdminCommunicationComplaintDomain> {
  const rows = extractReturningRows(
    await manager.query(INSERT_COMPLAINT_SQL, [
      input.libraryId,
      input.branchId,
      input.anonymous ? null : input.memberId,
      input.anonymous,
      input.subject,
      input.description,
      input.priority,
      input.category,
      input.seatNumber,
      input.anonymous ? null : input.studentName,
      input.anonymous ? null : input.studentPhone,
    ]),
  ) as AdminComplaintSqlRow[];
  return mapAdminComplaintRow(rows[0]!);
}

export async function updateAdminComplaintStatusRow(
  manager: EntityManager,
  libraryId: string,
  id: string,
  input: AdminComplaintUpdateStatusInput,
  branchId?: string,
): Promise<AdminCommunicationComplaintDomain | null> {
  const sets: string[] = [
    'status = $3::public.admin_complaints_status_enum',
    'updated_at = NOW()',
    'revision = revision + 1',
  ];
  const params: unknown[] = [libraryId, id, input.status];

  if (input.status === AdminComplaintStatus.RESOLVED) {
    params.push(ADMIN_COMMUNICATION_COMPLAINTS_DEFAULT_TIMEZONE);
    const tzParam = `$${params.length}::text`;
    sets.push(
      `resolved_date = (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), ${tzParam}))::date`,
    );
    params.push(input.resolvedBy);
    sets.push(`resolved_by = $${params.length}`);
  } else {
    sets.push('resolved_date = NULL', 'resolved_by = NULL');
  }
  if (input.isEscalatedToHq !== undefined) {
    params.push(input.isEscalatedToHq);
    sets.push(`is_escalated_to_hq = $${params.length}`);
  }
  if (input.resolvedNote !== undefined) {
    params.push(input.resolvedNote);
    sets.push(`resolved_note = $${params.length}`);
  }

  let branchPredicate = '';
  if (branchId) {
    params.push(branchId);
    branchPredicate = ` AND branch_id = $${params.length}::uuid`;
  }

  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_complaints SET ${sets.join(', ')}
        WHERE library_id = $1::uuid AND id = $2::uuid${branchPredicate} AND deleted_at IS NULL
        RETURNING *, ${BRANCH_NAME_RETURNING}`,
      params,
    ),
  ) as AdminComplaintSqlRow[];
  return rows[0] ? mapAdminComplaintRow(rows[0]) : null;
}

export async function insertComplaintAuditLog(manager: EntityManager, input: AdminComplaintAuditLogInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, library_id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, old_value, new_value, detail
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'admin_complaints', $6::text, $7::uuid, $8::jsonb, $9::jsonb, $10)`,
    [
      randomUUID(),
      input.libraryId,
      input.actorId,
      input.actorRole,
      input.operation,
      input.resourceId,
      input.requestId,
      input.oldValue ? JSON.stringify(input.oldValue) : null,
      input.newValue ? JSON.stringify(input.newValue) : null,
      input.detail ?? null,
    ],
  );
}

export async function insertComplaintOutboxEvent(manager: EntityManager, input: AdminComplaintOutboxEventInput): Promise<void> {
  const envelope = {
    eventName: input.eventType,
    eventVersion: ADMIN_COMMUNICATION_COMPLAINTS_OUTBOX_SCHEMA_VERSION,
    tenantScope: {
      libraryId: input.libraryId ?? (typeof input.payload.libraryId === 'string' ? input.payload.libraryId : null),
      branchId: input.branchId ?? (typeof input.payload.branchId === 'string' ? input.payload.branchId : null),
    },
    aggregateId: input.aggregateId,
    actorId: input.actorId ?? (typeof input.payload.actorId === 'string' ? input.payload.actorId : null),
    occurredAt: new Date().toISOString(),
    correlationId: input.requestId ?? null,
    ...input.payload,
  };
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
    [
      randomUUID(),
      randomUUID(),
      input.eventType,
      input.aggregateId,
      JSON.stringify(envelope),
      ADMIN_COMMUNICATION_COMPLAINTS_OUTBOX_SCHEMA_VERSION,
    ],
  );
}
