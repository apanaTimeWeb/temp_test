// RESPONSIBILITY: Write repository for TENANT_DB admin_branch_settings, audit_logs, and outbox_events.
// FLOW: AdminSettingsBranchesService -> AdminSettingsBranchesWriteRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { ADMIN_SETTINGS_BRANCHES_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-constants/admin-settings-branches.constants.js';
import {
  AdminSettingsBranchesConflictException,
  AdminSettingsBranchesTransactionFailedException,
} from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-exceptions/admin-settings-branches.exceptions.js';
import {
  AdminSettingsBranchesMapper,
  type AdminSettingsBranchDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-mappers/admin-settings-branches.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminSettingsBranchDomain } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-domain/admin-settings-branches.domain.js';
import type {
  BranchSettingAuditLogInput,
  BranchSettingOutboxEventInput,
  CreateBranchInput,
  UpsertBranchSettingInput,
} from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-types/admin-settings-branches.types.js';

@Injectable()
export class AdminSettingsBranchesWriteRepository {
  constructor(private readonly mapper: AdminSettingsBranchesMapper) {}

  /** Inserts a new branch into public.branches and initializes admin_branch_settings atomically inside the active transaction. */
  async createBranch(manager: EntityManager, input: CreateBranchInput): Promise<AdminSettingsBranchDomain> {
    const dbStatus = input.status === 'INACTIVE' ? 'inactive' : 'active';
    const branchRows = extractReturningRows(
      await manager.query(
        `INSERT INTO public.branches
           (id, library_id, code, name, city, address, phone, email, working_hours, capacity, status)
         VALUES
           ($1::uuid, $2::uuid, $3, $4, $5, $6, $7, $8, $9, $10::integer, $11)
         RETURNING id::text AS id`,
        [
          input.branchId, input.libraryId, input.code, input.name, input.city,
          input.address, input.phone, input.email, input.timingLabel, input.totalCapacity, dbStatus,
        ],
      ),
    ) as Array<{ id?: string }>;
    if (!branchRows[0]?.id) throw new AdminSettingsBranchesTransactionFailedException();

    const rows = extractReturningRows(
      await manager.query(
        `INSERT INTO public.admin_branch_settings
           (id, library_id, branch_id, manager_name, timing_label, total_capacity, locker_capacity, status, support_phone, support_email, address_override)
         VALUES
           ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6::integer, $14::integer, $7::text::public.admin_branch_settings_status_enum, $8, $9, $10)
         RETURNING branch_id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                   $11::text AS name, $12::text AS code, $13::text AS city,
                   address_override AS address, support_phone AS phone, support_email AS email,
                   manager_name, timing_label, total_capacity, locker_capacity, status::text AS status, updated_at`,
        [
          randomUUID(), input.libraryId, input.branchId, input.managerName, input.timingLabel,
          input.totalCapacity, input.status, input.phone, input.email, input.address,
          input.name, input.code, input.city, input.lockerCapacity ?? 0,
        ],
      ),
    ) as AdminSettingsBranchDbRow[];
    if (!rows[0]) throw new AdminSettingsBranchesTransactionFailedException();
    return this.mapper.toDomain({ ...rows[0], active_seat_count: 0, active_locker_count: 0 });
  }

  /** Upserts branch operational settings preserving live public.branches defaults on first write and allowing explicit null clears. */
  async upsertBranchSetting(manager: EntityManager, input: UpsertBranchSettingInput): Promise<AdminSettingsBranchDomain> {
    if (input.status === 'INACTIVE') {
      // SEC-07: Serialize branch status transitions per library to prevent concurrent last-branch deactivation.
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`branch_status:${input.libraryId.toLowerCase()}`]);
      const guardRows = (await manager.query(
        `SELECT
           (SELECT COUNT(*)::int FROM public.branches b
             WHERE b.library_id = $1::uuid AND b.id <> $2::uuid AND b.deleted_at IS NULL
               AND LOWER(COALESCE(b.status, 'active')) = 'active') AS other_active_branches,
           (SELECT COUNT(*)::int FROM public.admin_members m
             WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid AND m.deleted_at IS NULL
               AND m.status::text = 'ACTIVE') AS active_members,
           (SELECT COUNT(*)::int FROM public.admin_daily_settlements ds
             WHERE ds.library_id = $1::uuid AND ds.branch_id = $2::uuid AND ds.deleted_at IS NULL
               AND ds.status::text IN ('PENDING_APPROVAL', 'DISCREPANCY_FLAGGED')) AS open_settlements`,
        [input.libraryId, input.branchId],
      )) as Array<{ other_active_branches?: number; active_members?: number; open_settlements?: number }>;
      if (Number(guardRows[0]?.other_active_branches ?? 0) === 0) {
        throw new AdminSettingsBranchesConflictException('Cannot deactivate the last active branch of the library.');
      }
      if (Number(guardRows[0]?.active_members ?? 0) > 0) {
        throw new AdminSettingsBranchesConflictException(`Cannot deactivate branch with ${Number(guardRows[0]?.active_members)} active member(s). Transfer or exit members first.`);
      }
      if (Number(guardRows[0]?.open_settlements ?? 0) > 0) {
        throw new AdminSettingsBranchesConflictException(`Cannot deactivate branch with ${Number(guardRows[0]?.open_settlements)} open daily settlement(s). Resolve pending or flagged settlements first.`);
      }
    }
    if (input.totalCapacity !== null && input.totalCapacity !== undefined) {
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`lib_quota:${input.libraryId.toLowerCase()}:SEATS`]);
      const seatCntRows = (await manager.query(
        `SELECT COUNT(*)::int AS cnt FROM public.admin_seats WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL`,
        [input.libraryId, input.branchId],
      )) as Array<{ cnt: number }>;
      const activeSeats = Number(seatCntRows[0]?.cnt ?? 0);
      if (activeSeats > 0 && input.totalCapacity < activeSeats) {
        throw new AdminSettingsBranchesConflictException(`Cannot shrink seat capacity (${input.totalCapacity}) below existing active seats (${activeSeats}).`);
      }
      const seatQuotaRows = (await manager.query(
        `SELECT p.seat_limit,
                COALESCE((SELECT SUM(COALESCE(bs.total_capacity, b.capacity, 0))::int
                            FROM public.branches b
                            LEFT JOIN public.admin_branch_settings bs
                              ON bs.branch_id = b.id AND bs.library_id = b.library_id AND bs.deleted_at IS NULL
                           WHERE b.library_id = $1::uuid AND b.id <> $2::uuid AND b.deleted_at IS NULL), 0) AS other_cap
           FROM public.superadmin_saas_subscriptions s
           JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
          WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL
            AND s.status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD')
          ORDER BY s.updated_at DESC, s.id DESC LIMIT 1`,
        [input.libraryId, input.branchId],
      )) as Array<{ seat_limit: number | null; other_cap: number }>;
      const seatLimit = seatQuotaRows[0]?.seat_limit;
      const otherSeatCap = Number(seatQuotaRows[0]?.other_cap ?? 0);
      if (seatLimit !== null && seatLimit !== undefined && Number(seatLimit) >= 0 && otherSeatCap + input.totalCapacity > Number(seatLimit)) {
        throw new AdminSettingsBranchesConflictException(
          `Seat capacity (${input.totalCapacity}) exceeds your active plan seat limit (${Number(seatLimit)} total, ${otherSeatCap} allocated to other branches).`,
        );
      }
    }
    if (input.lockerCapacity !== null && input.lockerCapacity !== undefined) {
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`lib_quota:${input.libraryId.toLowerCase()}:LOCKERS`]);
      const lockerCntRows = (await manager.query(
        `SELECT COUNT(*)::int AS cnt FROM public.admin_lockers WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL`,
        [input.libraryId, input.branchId],
      )) as Array<{ cnt: number }>;
      const activeLockers = Number(lockerCntRows[0]?.cnt ?? 0);
      if (activeLockers > 0 && input.lockerCapacity < activeLockers) {
        throw new AdminSettingsBranchesConflictException(`Cannot shrink locker capacity (${input.lockerCapacity}) below existing active lockers (${activeLockers}).`);
      }
      const lockerQuotaRows = (await manager.query(
        `SELECT p.locker_limit,
                COALESCE((SELECT SUM(COALESCE(bs.locker_capacity, 0))::int
                            FROM public.branches b
                            LEFT JOIN public.admin_branch_settings bs
                              ON bs.branch_id = b.id AND bs.library_id = b.library_id AND bs.deleted_at IS NULL
                           WHERE b.library_id = $1::uuid AND b.id <> $2::uuid AND b.deleted_at IS NULL), 0) AS other_cap
           FROM public.superadmin_saas_subscriptions s
           JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
          WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL
            AND s.status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD')
          ORDER BY s.updated_at DESC, s.id DESC LIMIT 1`,
        [input.libraryId, input.branchId],
      )) as Array<{ locker_limit: number | null; other_cap: number }>;
      const lockerLimit = lockerQuotaRows[0]?.locker_limit;
      const otherLockerCap = Number(lockerQuotaRows[0]?.other_cap ?? 0);
      if (lockerLimit !== null && lockerLimit !== undefined && Number(lockerLimit) >= 0 && otherLockerCap + input.lockerCapacity > Number(lockerLimit)) {
        throw new AdminSettingsBranchesConflictException(
          `Locker capacity (${input.lockerCapacity}) exceeds your active plan locker limit (${Number(lockerLimit)} total, ${otherLockerCap} allocated to other branches).`,
        );
      }
    }
    const hasManager = input.managerName !== undefined;
    const hasTiming = input.timingLabel !== undefined;
    const hasPhone = input.phone !== undefined;
    const hasEmail = input.email !== undefined;
    const hasAddress = input.address !== undefined;
    const rows = extractReturningRows(
      await manager.query(
        `INSERT INTO public.admin_branch_settings
           (id, library_id, branch_id, manager_name, timing_label, total_capacity, locker_capacity, status, support_phone, support_email, address_override)
         SELECT
           $1::uuid, b.library_id, b.id, $4, COALESCE($5, b.working_hours), COALESCE($6::integer, b.capacity, 0),
           COALESCE($16::integer, 0),
           COALESCE(
             $7::text::public.admin_branch_settings_status_enum,
             CASE WHEN LOWER(COALESCE(b.status, 'active')) = 'active' THEN 'ACTIVE'::public.admin_branch_settings_status_enum ELSE 'INACTIVE'::public.admin_branch_settings_status_enum END
           ),
           $8, $9, $10
         FROM public.branches b
         WHERE b.library_id = $2::uuid AND b.id = $3::uuid AND b.deleted_at IS NULL
         ON CONFLICT (library_id, branch_id)
         DO UPDATE SET
           deleted_at = NULL,
           manager_name = CASE WHEN $11::boolean THEN EXCLUDED.manager_name ELSE admin_branch_settings.manager_name END,
           timing_label = CASE WHEN $12::boolean THEN $5 ELSE admin_branch_settings.timing_label END,
           total_capacity = CASE WHEN $6::integer IS NOT NULL THEN EXCLUDED.total_capacity ELSE admin_branch_settings.total_capacity END,
           locker_capacity = CASE WHEN $16::integer IS NOT NULL THEN $16::integer ELSE admin_branch_settings.locker_capacity END,
           status = CASE WHEN $7::text IS NOT NULL THEN $7::text::public.admin_branch_settings_status_enum ELSE admin_branch_settings.status END,
           support_phone = CASE WHEN $13::boolean THEN EXCLUDED.support_phone ELSE admin_branch_settings.support_phone END,
           support_email = CASE WHEN $14::boolean THEN EXCLUDED.support_email ELSE admin_branch_settings.support_email END,
           address_override = CASE WHEN $15::boolean THEN EXCLUDED.address_override ELSE admin_branch_settings.address_override END,
           revision = admin_branch_settings.revision + 1,
           updated_at = CURRENT_TIMESTAMP
         RETURNING branch_id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                   (SELECT b.name FROM public.branches b WHERE b.id = admin_branch_settings.branch_id AND b.library_id = admin_branch_settings.library_id AND b.deleted_at IS NULL LIMIT 1) AS name,
                   (SELECT b.code FROM public.branches b WHERE b.id = admin_branch_settings.branch_id AND b.library_id = admin_branch_settings.library_id AND b.deleted_at IS NULL LIMIT 1) AS code,
                   (SELECT b.city FROM public.branches b WHERE b.id = admin_branch_settings.branch_id AND b.library_id = admin_branch_settings.library_id AND b.deleted_at IS NULL LIMIT 1) AS city,
                   COALESCE(address_override, (SELECT b.address FROM public.branches b WHERE b.id = admin_branch_settings.branch_id AND b.library_id = admin_branch_settings.library_id AND b.deleted_at IS NULL LIMIT 1)) AS address,
                   COALESCE(support_phone, (SELECT b.phone FROM public.branches b WHERE b.id = admin_branch_settings.branch_id AND b.library_id = admin_branch_settings.library_id AND b.deleted_at IS NULL LIMIT 1)) AS phone,
                   COALESCE(support_email, (SELECT b.email FROM public.branches b WHERE b.id = admin_branch_settings.branch_id AND b.library_id = admin_branch_settings.library_id AND b.deleted_at IS NULL LIMIT 1)) AS email,
                   manager_name,
                   COALESCE(timing_label, (SELECT b.working_hours FROM public.branches b WHERE b.id = admin_branch_settings.branch_id AND b.library_id = admin_branch_settings.library_id AND b.deleted_at IS NULL LIMIT 1)) AS timing_label,
                   total_capacity, locker_capacity, status::text AS status, updated_at`,
        [
          randomUUID(), input.libraryId, input.branchId, input.managerName ?? null, input.timingLabel ?? null,
          input.totalCapacity, input.status, input.phone ?? null, input.email ?? null, input.address ?? null,
          hasManager, hasTiming, hasPhone, hasEmail, hasAddress, input.lockerCapacity ?? null,
        ],
      ),
    ) as AdminSettingsBranchDbRow[];

    if (!rows[0]) throw new AdminSettingsBranchesTransactionFailedException();

    // Keep public.branches synchronized so SuperAdmin and global branch lookups never drift from admin_branch_settings.
    await manager.query(
      `UPDATE public.branches
          SET working_hours = CASE WHEN $3::boolean THEN $4 ELSE working_hours END,
              capacity = CASE WHEN $5::integer IS NOT NULL THEN $5::integer ELSE capacity END,
              status = CASE WHEN $6::text IS NOT NULL THEN LOWER($6::text) ELSE status END,
              phone = CASE WHEN $7::boolean THEN $8 ELSE phone END,
              email = CASE WHEN $9::boolean THEN $10 ELSE email END,
              address = CASE WHEN $11::boolean THEN $12 ELSE address END,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [
        input.libraryId,
        input.branchId,
        hasTiming,
        input.timingLabel ?? null,
        input.totalCapacity,
        input.status,
        hasPhone,
        input.phone ?? null,
        hasEmail,
        input.email ?? null,
        hasAddress,
        input.address ?? null,
      ],
    );
    return this.mapper.toDomain(rows[0]);
  }

  /** Writes an audit trail record in public.audit_logs within the active transaction. */
  async writeAuditLog(manager: EntityManager, input: BranchSettingAuditLogInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs (
         id, library_id, actor_id, actor_role, operation, occurred_at, outcome,
         resource_type, resource_id, request_id, old_value, new_value
       ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'admin_branch_settings', $6, $7::uuid, $8::jsonb, $9::jsonb)`,
      [
        randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation,
        input.resourceId, input.requestId,
        input.oldValue ? JSON.stringify(input.oldValue) : null,
        JSON.stringify(input.newValue),
      ],
    );
  }

  /** Writes a Rule 50 transactional outbox event in public.outbox_events within the active transaction. */
  async writeOutboxEvent(manager: EntityManager, input: BranchSettingOutboxEventInput): Promise<void> {
    const eventId = randomUUID();
    await manager.query(
      `INSERT INTO public.outbox_events (
         id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
       ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
      [randomUUID(), eventId, input.eventType, input.aggregateId, JSON.stringify({ ...input.payload, eventId }), ADMIN_SETTINGS_BRANCHES_EVENT_SCHEMA_VERSION],
    );
  }
}
