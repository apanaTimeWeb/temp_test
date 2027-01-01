// RESPONSIBILITY: Parameterized write SQL queries for admin_enquiries, follow-ups, audit_logs, and outbox_events.
// FLOW: AdminMembersEnquiriesRepository -> write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';
import { ADMIN_MEMBERS_ENQUIRIES_DEFAULT_TIMEZONE, ADMIN_MEMBERS_ENQUIRIES_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-constants/admin-members-enquiries.constants.js';
import { AdminMembersEnquiriesTransactionFailedException } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-exceptions/admin-members-enquiries.exceptions.js';
import { mapEnquiryRow, mapFollowUpRow } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-mappers/admin-members-enquiries.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminMembersEnquiryDomain,
  AdminMembersEnquiryFollowUpDomain,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-domain/admin-members-enquiries.domain.js';
import type {
  AdminEnquiryAuditLogInput,
  AdminEnquiryCreateInput,
  AdminEnquiryDbRow,
  AdminEnquiryFollowUpDbRow,
  AdminEnquiryFollowUpInput,
  AdminEnquiryOutboxEventInput,
  AdminEnquiryUpdatePatch,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-types/admin-members-enquiries.types.js';

export async function insertEnquiryRecord(
  manager: EntityManager,
  input: AdminEnquiryCreateInput,
): Promise<AdminMembersEnquiryDomain> {
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_enquiries
         (id, library_id, branch_id, name, phone, preferred_shift, source, handled_by, status, notes, enquiry_date, revision)
       VALUES (
         $1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, 'NEW', $9,
         COALESCE(
           $10::date,
           (SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), $11::text))::date
              FROM public.libraries l WHERE l.id = $2::uuid AND l.deleted_at IS NULL LIMIT 1),
           CURRENT_DATE
         ),
         0
       )
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, name, phone,
                 preferred_shift, source, handled_by, status::text AS status, lost_reason, notes,
                 enquiry_date::text AS enquiry_date, converted_member_id::text AS converted_member_id, created_at`,
      [
        randomUUID(), input.libraryId, input.branchId, input.name, input.phone,
        input.preferredShift, input.source, input.handledBy, input.notes, input.enquiryDate,
        ADMIN_MEMBERS_ENQUIRIES_DEFAULT_TIMEZONE,
      ],
    ),
  ) as AdminEnquiryDbRow[];
  if (!rows[0]) throw new AdminMembersEnquiriesTransactionFailedException();
  return mapEnquiryRow(rows[0]);
}

export async function updateEnquiryRecord(
  manager: EntityManager,
  libraryId: string,
  enquiryId: string,
  patch: AdminEnquiryUpdatePatch,
  branchId?: string,
): Promise<AdminMembersEnquiryDomain | null> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_enquiries
          SET name = COALESCE($3, name),
              phone = COALESCE($4, phone),
              preferred_shift = CASE WHEN $10::boolean THEN $5 ELSE preferred_shift END,
              source = CASE WHEN $11::boolean THEN $6 ELSE source END,
              handled_by = CASE WHEN $12::boolean THEN $7 ELSE handled_by END,
              notes = CASE WHEN $13::boolean THEN $8 ELSE notes END,
              enquiry_date = COALESCE($9::date, enquiry_date),
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($14::uuid IS NULL OR branch_id = $14::uuid) AND deleted_at IS NULL
        RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, name, phone,
                  preferred_shift, source, handled_by, status::text AS status, lost_reason, notes,
                  enquiry_date::text AS enquiry_date, converted_member_id::text AS converted_member_id, created_at`,
      [
        libraryId, enquiryId, patch.name ?? null, patch.phone ?? null,
        patch.preferredShift ?? null, patch.source ?? null, patch.handledBy ?? null, patch.notes ?? null,
        patch.enquiryDate ?? null,
        patch.preferredShift !== undefined, patch.source !== undefined, patch.handledBy !== undefined, patch.notes !== undefined,
        branchId ?? null,
      ],
    ),
  ) as AdminEnquiryDbRow[];
  return rows[0] ? mapEnquiryRow(rows[0]) : null;
}

export async function softDeleteEnquiryRecord(
  manager: EntityManager,
  libraryId: string,
  enquiryId: string,
  branchId?: string,
): Promise<boolean> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_enquiries
          SET deleted_at = clock_timestamp(), revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        RETURNING id::text AS id`,
      [libraryId, enquiryId, branchId ?? null],
    ),
  ) as Array<{ id: string }>;
  if (!rows[0]) return false;
  await manager.query(
    `UPDATE public.admin_enquiry_follow_ups
        SET deleted_at = clock_timestamp(), revision = revision + 1, updated_at = CURRENT_TIMESTAMP
      WHERE library_id = $1::uuid AND enquiry_id = $2::uuid
        AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL`,
    [libraryId, enquiryId, branchId ?? null],
  );
  return true;
}

export async function updateEnquiryStatusRecord(
  manager: EntityManager,
  libraryId: string,
  enquiryId: string,
  status: string,
  lostReason: string | null,
  convertedMemberId: string | null,
  branchId?: string,
): Promise<AdminMembersEnquiryDomain | null> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_enquiries
          SET status = $3::varchar,
              lost_reason = CASE WHEN $3::varchar = 'LOST' THEN COALESCE($4::varchar, lost_reason) ELSE NULL END,
              converted_member_id = CASE WHEN $3::varchar = 'CONVERTED' THEN COALESCE($5::uuid, converted_member_id) ELSE NULL END,
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($6::uuid IS NULL OR branch_id = $6::uuid) AND deleted_at IS NULL
        RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, name, phone,
                  preferred_shift, source, handled_by, status::text AS status, lost_reason, notes,
                  enquiry_date::text AS enquiry_date, converted_member_id::text AS converted_member_id, created_at`,
      [libraryId, enquiryId, status, lostReason, convertedMemberId, branchId ?? null],
    ),
  ) as AdminEnquiryDbRow[];
  return rows[0] ? mapEnquiryRow(rows[0]) : null;
}

export async function insertEnquiryFollowUpRecord(
  manager: EntityManager,
  libraryId: string,
  enquiryId: string,
  input: AdminEnquiryFollowUpInput,
  branchId?: string,
): Promise<AdminMembersEnquiryFollowUpDomain | null> {
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_enquiry_follow_ups
         (id, library_id, branch_id, enquiry_id, follow_up_date, remark, by_staff_name, revision)
       SELECT $1::uuid, $2::uuid, e.branch_id, $3::uuid, $4::date, $5, $6, 0
         FROM public.admin_enquiries e
        WHERE e.library_id = $2::uuid AND e.id = $3::uuid
          AND ($7::uuid IS NULL OR e.branch_id = $7::uuid) AND e.deleted_at IS NULL
       RETURNING id::text AS id, enquiry_id::text AS enquiry_id, follow_up_date::text AS follow_up_date,
                 remark, by_staff_name, created_at`,
      [randomUUID(), libraryId, enquiryId, input.followUpDate, input.remark, input.byStaff, branchId ?? null],
    ),
  ) as AdminEnquiryFollowUpDbRow[];
  return rows[0] ? mapFollowUpRow(rows[0]) : null;
}

export async function insertEnquiryAuditLog(manager: EntityManager, input: AdminEnquiryAuditLogInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, library_id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, old_value, new_value
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', $6, $7, $8::uuid, $9::jsonb, $10::jsonb)`,
    [
      randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation,
      input.resourceType, input.resourceId, input.requestId,
      input.oldValue ? JSON.stringify(input.oldValue) : null,
      JSON.stringify(input.newValue),
    ],
  );
}

export async function insertEnquiryOutboxEvent(manager: EntityManager, input: AdminEnquiryOutboxEventInput): Promise<void> {
  const eventId = randomUUID();
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
    [randomUUID(), eventId, input.eventType, input.aggregateId, JSON.stringify({ ...input.payload, eventId }), ADMIN_MEMBERS_ENQUIRIES_EVENT_SCHEMA_VERSION],
  );
}
