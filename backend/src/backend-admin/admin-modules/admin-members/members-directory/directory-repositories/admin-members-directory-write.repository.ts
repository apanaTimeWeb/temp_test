// RESPONSIBILITY: Parameterized write SQL queries for admin_members, resource claims, ledger, audit_logs, and outbox_events.
// FLOW: AdminMembersDirectoryRepository -> write.repository.ts -> PostgreSQL

import {
  randomBytes,
  randomUUID } from 'node:crypto';

import { ADMIN_MEMBERS_DIRECTORY_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants.js';
import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { AdminMembersDirectoryConflictException,
  AdminMembersDirectoryTransactionFailedException,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-exceptions/admin-members-directory.exceptions.js';
import { mapMemberRow } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-mappers/admin-members-directory.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminMembersDirectoryDomain } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-domain/admin-members-directory.domain.js';
import type {
  MemberAuditLogInput,
  MemberCreateInput,
  MemberOutboxEventInput,
  MemberSqlRow,
  MemberUpdatePatch,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types.js';

const MEMBER_RETURNING_COLS = `
  id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
  master_user_id::text AS master_user_id, member_code, name, email, phone,
  plan_id::text AS plan_id, shift_id::text AS shift_id, seat_id::text AS seat_id,
  locker_id::text AS locker_id, enquiry_id::text AS enquiry_id, category, department,
  status::text AS status, fee_status::text AS fee_status, join_date, expiry_date,
  total_paid_minor::text AS total_paid_minor, due_fee_minor::text AS due_fee_minor,
  currency, consecutive_absent_days, created_at`;

export async function insertMemberAndClaimResources(
  manager: EntityManager,
  input: MemberCreateInput,
): Promise<AdminMembersDirectoryDomain> {
  const memberId = randomUUID();
  const memberCode = `MEM-${randomBytes(3).toString('hex').toUpperCase()}`;
  const feeStatus = input.dueFeeMinor > 0 ? 'DUE' : 'PAID';

  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_members
         (id, library_id, branch_id, member_code, name, email, phone, plan_id, shift_id, seat_id, locker_id, enquiry_id,
          category, department, status, fee_status, join_date, expiry_date, total_paid_minor, due_fee_minor, currency, consecutive_absent_days, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8::uuid, $9::uuid, $10::uuid, $11::uuid, $12::uuid,
               $13, $14, 'ACTIVE'::public.admin_members_status_enum, $15::public.admin_members_fee_status_enum,
               $16::date, $17::date, $18::bigint, $19::bigint, $20, 0, 0)
       RETURNING ${MEMBER_RETURNING_COLS}`,
      [
        memberId, input.libraryId, input.branchId, memberCode, input.name, input.email, input.phone,
        input.planId, input.shiftId, input.seatId, input.lockerId, input.enquiryId, input.category,
        input.department, feeStatus, input.joinDate, input.expiryDate,
        String(input.totalPaidMinor), String(input.dueFeeMinor), input.currency,
      ],
    ),
  ) as MemberSqlRow[];
  if (!rows[0]) throw new AdminMembersDirectoryTransactionFailedException();

  if (input.seatId) {
    const seatRows = extractReturningRows(await manager.query(
      `UPDATE public.admin_seats
          SET status = 'OCCUPIED'::public.admin_seats_status_enum, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid
          AND status = 'FREE'::public.admin_seats_status_enum AND deleted_at IS NULL
        RETURNING id::text AS id`,
      [input.libraryId, input.branchId, input.seatId],
    )) as Array<{ id: string }>;
    if (!seatRows[0]) throw new AdminMembersDirectoryConflictException('Requested seat is unavailable');
  }
  if (input.lockerId) {
    const lockerRows = extractReturningRows(await manager.query(
      `UPDATE public.admin_lockers
          SET status = 'OCCUPIED'::public.admin_lockers_status_enum, allotted_member_id = $4::uuid,
              allotted_date = COALESCE((SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'UTC'))::date FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), CURRENT_DATE),
              expiry_date = $5::date, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid
          AND status = 'FREE'::public.admin_lockers_status_enum AND allotted_member_id IS NULL AND deleted_at IS NULL
        RETURNING id::text AS id`,
      [input.libraryId, input.branchId, input.lockerId, memberId, input.expiryDate],
    )) as Array<{ id: string }>;
    if (!lockerRows[0]) throw new AdminMembersDirectoryConflictException('Requested locker is unavailable');
  }
  if (input.enquiryId) {
    const enqRows = extractReturningRows(await manager.query(
      `UPDATE public.admin_enquiries
          SET status = 'CONVERTED', converted_member_id = $4::uuid, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid
          AND status::text <> 'CONVERTED' AND deleted_at IS NULL
        RETURNING id::text AS id`,
      [input.libraryId, input.branchId, input.enquiryId, memberId],
    )) as Array<{ id: string }>;
    if (!enqRows[0]) throw new AdminMembersDirectoryConflictException('Referenced enquiry could not be converted');
  }
  if (BigInt(input.totalPaidMinor) > 0n) {
    await manager.query(
      `INSERT INTO public.ledger_entries (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES ($1::uuid, $2::uuid, $3::uuid, 'CASH_RECEIPTS', 'DEBIT', $4::bigint, $5),
              ($6::uuid, $2::uuid, $3::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $4::bigint, $5)`,
      [randomUUID(), input.libraryId, randomUUID(), String(input.totalPaidMinor), input.currency, randomUUID()],
    );
  }
  if (BigInt(input.dueFeeMinor) > 0n) {
    await manager.query(
      `INSERT INTO public.ledger_entries (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES ($1::uuid, $2::uuid, $3::uuid, 'ACCOUNTS_RECEIVABLE', 'DEBIT', $4::bigint, $5),
              ($6::uuid, $2::uuid, $3::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $4::bigint, $5)`,
      [randomUUID(), input.libraryId, randomUUID(), String(input.dueFeeMinor), input.currency, randomUUID()],
    );
  }
  return mapMemberRow(rows[0]);
}

export async function updateMemberRecord(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
  patch: MemberUpdatePatch,
  branchId?: string,
): Promise<AdminMembersDirectoryDomain | null> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_members
          SET name = COALESCE($3, name), phone = COALESCE($4, phone),
              plan_id = COALESCE($5::uuid, plan_id), shift_id = COALESCE($6::uuid, shift_id),
              seat_id = COALESCE($7::uuid, seat_id), locker_id = COALESCE($8::uuid, locker_id),
              status = COALESCE($9::public.admin_members_status_enum, status),
              fee_status = COALESCE($10::public.admin_members_fee_status_enum, fee_status),
              expiry_date = COALESCE($11::date, expiry_date),
              category = COALESCE($12, category), department = COALESCE($13, department),
              revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($14::uuid IS NULL OR branch_id = $14::uuid) AND deleted_at IS NULL
        RETURNING ${MEMBER_RETURNING_COLS}`,
      [
        libraryId, memberId, patch.name ?? null, patch.phone ?? null,
        patch.planId ?? null, patch.shiftId ?? null, patch.seatId ?? null, patch.lockerId ?? null,
        patch.status ?? null, patch.feeStatus ?? null, patch.expiryDate ?? null,
        patch.category ?? null, patch.department ?? null, branchId ?? null,
      ],
    ),
  ) as MemberSqlRow[];
  return rows[0] ? mapMemberRow(rows[0]) : null;
}

export async function softDeleteMemberRecord(manager: EntityManager, libraryId: string, memberId: string, branchId?: string): Promise<boolean> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_members
          SET deleted_at = clock_timestamp(), updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        RETURNING id::text AS id`,
      [libraryId, memberId, branchId ?? null],
    ),
  ) as Array<{ id: string }>;
  return Boolean(rows[0]);
}

export async function insertMemberAuditLog(manager: EntityManager, input: MemberAuditLogInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, library_id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, old_value, new_value
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', $6, $7, $8::uuid, $9::jsonb, $10::jsonb)`,
    [randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation, input.resourceType, input.resourceId, input.requestId, input.oldValue ? JSON.stringify(input.oldValue) : null, input.newValue ? JSON.stringify(input.newValue) : null],
  );
}

export async function insertMemberOutboxEvent(manager: EntityManager, input: MemberOutboxEventInput): Promise<void> {
  const eventId = randomUUID();
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
    [randomUUID(), eventId, input.eventType, input.aggregateId, JSON.stringify({ ...input.payload, eventId }), ADMIN_MEMBERS_DIRECTORY_EVENT_SCHEMA_VERSION],
  );
}
