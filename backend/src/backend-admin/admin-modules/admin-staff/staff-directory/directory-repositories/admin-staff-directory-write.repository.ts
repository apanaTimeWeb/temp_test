// RESPONSIBILITY: Concern-split write repository for admin_staff CRUD, audit_logs, and transactional outbox_events.
// FLOW: AdminStaffDirectoryService -> AdminStaffDirectoryWriteRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';
import { ADMIN_STAFF_DIRECTORY_OUTBOX_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-constants/admin-staff-directory.constants.js';
import { AdminStaffDirectoryNotFoundException } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-exceptions/admin-staff-directory.exceptions.js';
import { type AdminStaffSqlRow, mapAdminStaffRowToDomain } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-mappers/admin-staff-directory.mapper.js';
import type { EntityManager } from 'typeorm';
import type { AdminStaffDirectoryDomain } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';
import type { CreateStaffInput, DirectoryAuditLogEntry, DirectoryOutboxEventEntry, UpdateStaffPatchInput } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-types/admin-staff-directory.types.js';

@Injectable()
export class AdminStaffDirectoryWriteRepository {
  /** Inserts a new admin_staff record with explicit PG enum cast. */
  async createStaff(manager: EntityManager, input: CreateStaffInput, branchName: string | null): Promise<AdminStaffDirectoryDomain> {
    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_staff (
        library_id, branch_id, master_user_id, branch_manager_assignment_id,
        staff_code, name, username, email, phone, role_label, status,
        base_salary_minor, currency, bank_details, upi_id
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4::uuid,
        $5, $6, $7, LOWER($8), $9, $10, $11::public.admin_staff_status_enum,
        $12::bigint, $13, $14::jsonb, $15
      )
      RETURNING id, library_id, branch_id, master_user_id, branch_manager_assignment_id,
                staff_code, name, username, email, phone, role_label, status::text AS status,
                base_salary_minor, currency, last_active_at, bank_details, upi_id, revision, created_at, updated_at`,
      [
        input.libraryId, input.branchId, input.masterUserId, input.branchManagerAssignmentId,
        input.staffCode, input.name, input.username, input.email, input.phone, input.roleLabel,
        input.status, input.baseSalaryMinor, input.currency,
        input.bankDetails ? JSON.stringify(input.bankDetails) : null,
        input.bankDetails?.upiId?.trim() || null,
      ],
    )) as AdminStaffSqlRow[];
    return mapAdminStaffRowToDomain({ ...rows[0]!, branch_name: branchName });
  }

  /** Updates an existing admin_staff record and syncs linked user status/sessions with targeted cache invalidation. */
  async updateStaff(
    manager: EntityManager,
    libraryId: string,
    id: string,
    patch: UpdateStaffPatchInput,
    authorizedBranchId?: string,
  ): Promise<AdminStaffDirectoryDomain> {
    const sets: string[] = ['updated_at = NOW()', 'revision = revision + 1'];
    const params: unknown[] = [libraryId, id];
    if (patch.branchId !== undefined) { params.push(patch.branchId); sets.push(`branch_id = $${params.length}::uuid`); }
    if (patch.name !== undefined) { params.push(patch.name); sets.push(`name = $${params.length}`); }
    if (patch.phone !== undefined) { params.push(patch.phone); sets.push(`phone = $${params.length}`); }
    if (patch.roleLabel !== undefined) { params.push(patch.roleLabel); sets.push(`role_label = $${params.length}`); }
    if (patch.status !== undefined) { params.push(patch.status); sets.push(`status = $${params.length}::public.admin_staff_status_enum`); }
    if (patch.baseSalaryMinor !== undefined) { params.push(patch.baseSalaryMinor); sets.push(`base_salary_minor = $${params.length}::bigint`); }
    if (patch.currency !== undefined) { params.push(patch.currency); sets.push(`currency = $${params.length}`); }
    if (patch.bankDetails !== undefined) {
      const hasExplicitUpi = patch.bankDetails !== null && patch.bankDetails.upiId !== undefined;
      const normalizedUpi = hasExplicitUpi ? (patch.bankDetails?.upiId?.trim() || null) : null;
      if (patch.bankDetails === null) {
        sets.push(`bank_details = NULL`);
        sets.push(`upi_id = NULL`);
      } else if (hasExplicitUpi) {
        const cleanBank = { ...patch.bankDetails };
        if (!normalizedUpi) delete cleanBank.upiId;
        params.push(JSON.stringify(cleanBank));
        sets.push(`bank_details = $${params.length}::jsonb`);
        params.push(normalizedUpi);
        sets.push(`upi_id = $${params.length}`);
      } else {
        // Preserve existing upi_id when caller updates bank fields without explicitly supplying/clearing upiId.
        params.push(JSON.stringify(patch.bankDetails));
        const jsonIdx = params.length;
        sets.push(`bank_details = CASE WHEN COALESCE(NULLIF(BTRIM(upi_id), ''), NULLIF(BTRIM(bank_details->>'upiId'), '')) IS NOT NULL THEN jsonb_set($${jsonIdx}::jsonb, '{upiId}', to_jsonb(COALESCE(NULLIF(BTRIM(upi_id), ''), BTRIM(bank_details->>'upiId'))), true) ELSE $${jsonIdx}::jsonb END`);
      }
    }
    params.push(authorizedBranchId ?? null);
    const branchPred = `$${params.length}::uuid`;
    const rows = extractReturningRows(await manager.query(
      `WITH updated AS (
         UPDATE public.admin_staff SET ${sets.join(', ')}
          WHERE library_id = $1::uuid AND id = $2::uuid AND (${branchPred} IS NULL OR branch_id = ${branchPred}) AND deleted_at IS NULL
          RETURNING id, library_id, branch_id, master_user_id, branch_manager_assignment_id,
                    staff_code, name, username, email, phone, role_label, status::text AS status,
                    base_salary_minor, currency, last_active_at, bank_details, upi_id, photo_storage_key, revision, created_at, updated_at
       )
       SELECT u.*, b.name AS branch_name
         FROM updated u
         LEFT JOIN public.branches b ON b.id = u.branch_id AND b.library_id = u.library_id AND b.deleted_at IS NULL`,
      params,
    )) as AdminStaffSqlRow[];
    if (rows.length === 0) throw new AdminStaffDirectoryNotFoundException();
    if ((patch.status !== undefined || patch.branchId !== undefined || patch.name !== undefined || patch.phone !== undefined) && rows[0]!.master_user_id) {
      const masterUserId = rows[0]!.master_user_id;
      const scopeGuard = `AND EXISTS (SELECT 1 FROM public.role_user_assignments rua INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL WHERE rua.user_id = $1::uuid AND rua.library_id = $3::uuid AND LOWER(r.name) = 'manager' AND rua.deleted_at IS NULL)
        AND NOT EXISTS (SELECT 1 FROM public.role_user_assignments rua2 INNER JOIN public.roles r2 ON r2.id = rua2.role_id AND r2.deleted_at IS NULL WHERE rua2.user_id = $1::uuid AND rua2.deleted_at IS NULL AND (rua2.library_id IS DISTINCT FROM $3::uuid OR LOWER(r2.name) <> 'manager'))`;
      let shouldRevoke = false;
      if (patch.branchId !== undefined) {
        const updatedAssignments = extractReturningRows(await manager.query(
          `UPDATE public.role_user_assignments rua
              SET branch_ref_id = $2::uuid, updated_at = NOW()
             FROM public.roles r
            WHERE rua.user_id = $1::uuid AND rua.library_id = $3::uuid AND rua.role_id = r.id
              AND LOWER(r.name) = 'manager' AND rua.deleted_at IS NULL AND r.deleted_at IS NULL
              AND NOT EXISTS (SELECT 1 FROM public.role_user_assignments rua2 INNER JOIN public.roles r2 ON r2.id = rua2.role_id AND r2.deleted_at IS NULL WHERE rua2.user_id = $1::uuid AND rua2.deleted_at IS NULL AND (rua2.library_id IS DISTINCT FROM $3::uuid OR LOWER(r2.name) <> 'manager'))
            RETURNING rua.id::text AS id`,
          [masterUserId, patch.branchId, libraryId],
        )) as Array<{ id: string }>;
        if (updatedAssignments.length > 0) shouldRevoke = true;
      }
      if (patch.status !== undefined || patch.name !== undefined || patch.phone !== undefined) {
        const userParams: unknown[] = [masterUserId, patch.status ?? null, libraryId, patch.name ?? null, patch.phone ?? null];
        const updatedUsers = extractReturningRows(await manager.query(
          `UPDATE public.users
              SET status = COALESCE($2, status), display_name = COALESCE($4, display_name),
                  phone = COALESCE($5, phone), revision = revision + 1, updated_at = NOW()
            WHERE id = $1::uuid AND deleted_at IS NULL ${scopeGuard}
            RETURNING id::text AS id`,
          userParams,
        )) as Array<{ id: string }>;
        if (updatedUsers.length > 0 && patch.status !== undefined && patch.status !== 'ACTIVE') shouldRevoke = true;
      }
      if (shouldRevoke) {
        await manager.query(
          `UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = NOW(), revision = revision + 1, updated_at = NOW()
            WHERE user_id = $1::uuid AND revoked_at IS NULL AND deleted_at IS NULL AND (expires_at IS NULL OR expires_at > NOW())`,
          [masterUserId],
        );
      }
    }
    return mapAdminStaffRowToDomain(rows[0]!);
  }

  /** Soft-deletes a staff profile and deactivates/revokes any linked platform user account (cache invalidated post-commit by caller). */
  async softDeleteStaff(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<{ id: string; masterUserId?: string | null }> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_staff
          SET deleted_at = NOW(), status = 'DEACTIVATED'::public.admin_staff_status_enum, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        RETURNING id::text AS id, master_user_id::text AS master_user_id`,
      [libraryId, id, branchId ?? null],
    )) as Array<{ id: string; master_user_id: string | null }>;
    if (rows.length === 0) throw new AdminStaffDirectoryNotFoundException();
    let masterUserId: string | null = null;
    if (rows[0]!.master_user_id) {
      const scopeGuard = `AND EXISTS (SELECT 1 FROM public.role_user_assignments rua INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL WHERE rua.user_id = $1::uuid AND rua.library_id = $2::uuid AND LOWER(r.name) = 'manager' AND rua.deleted_at IS NULL)
        AND NOT EXISTS (SELECT 1 FROM public.role_user_assignments rua2 INNER JOIN public.roles r2 ON r2.id = rua2.role_id AND r2.deleted_at IS NULL WHERE rua2.user_id = $1::uuid AND rua2.deleted_at IS NULL AND (rua2.library_id IS DISTINCT FROM $2::uuid OR LOWER(r2.name) <> 'manager'))`;
      const deletedUsers = extractReturningRows(await manager.query(`UPDATE public.users SET status = 'DEACTIVATED', deleted_at = NOW(), revision = revision + 1, updated_at = NOW() WHERE id = $1::uuid AND deleted_at IS NULL ${scopeGuard} RETURNING id::text AS id`, [rows[0]!.master_user_id, libraryId])) as Array<{ id: string }>;
      if (deletedUsers.length > 0) {
        masterUserId = rows[0]!.master_user_id;
        await manager.query(
          `UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = NOW(), revision = revision + 1, updated_at = NOW()
            WHERE user_id = $1::uuid AND revoked_at IS NULL AND deleted_at IS NULL AND (expires_at IS NULL OR expires_at > NOW())`,
          [masterUserId],
        );
        await manager.query(
          `UPDATE public.role_user_assignments SET deleted_at = NOW(), updated_at = NOW()
            WHERE user_id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL`,
          [masterUserId, libraryId],
        );
      }
    }
    return { id: rows[0]!.id, masterUserId };
  }

  /** Writes an immutable audit log record within the active transaction. */
  async writeAuditLog(manager: EntityManager, entry: DirectoryAuditLogEntry): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs (
        id, library_id, actor_id, actor_role, operation, occurred_at, outcome,
        resource_type, resource_id, request_id, reason, old_value, new_value, ip_address
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS',
        $6, $7, $8::uuid, $9, $10::jsonb, $11::jsonb, $12::inet
      )`,
      [randomUUID(), entry.libraryId, entry.actorId, entry.actorRole, entry.operation, entry.resourceType, entry.resourceId, entry.requestId, entry.reason, entry.oldValue ? JSON.stringify(entry.oldValue) : null, entry.newValue ? JSON.stringify(entry.newValue) : null, entry.ipAddress ?? null],
    );
  }

  /** Writes a Rule 50 transactional outbox event within the active transaction. */
  async writeOutboxEvent(manager: EntityManager, entry: DirectoryOutboxEventEntry): Promise<void> {
    const eventId = randomUUID();
    await manager.query(
      `INSERT INTO public.outbox_events
        (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
      [randomUUID(), eventId, entry.eventType, entry.aggregateId, JSON.stringify({ ...entry.payload, eventId }), ADMIN_STAFF_DIRECTORY_OUTBOX_SCHEMA_VERSION],
    );
  }
}
