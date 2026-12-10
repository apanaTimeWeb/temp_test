// RESPONSIBILITY: Parameterized SQL repository for admin_staff CRUD & branch verification.
// FLOW: AdminStaffDirectoryRepository -> AdminStaffDirectoryRepositoryBase -> PostgreSQL (admin_staff, branches)

import { Injectable } from '@nestjs/common';

import {
  AdminStaffDirectoryConflictException,
  AdminStaffDirectoryNotFoundException,
  AdminStaffDirectoryValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-exceptions/admin-staff-directory.exceptions.js';
import { type AdminStaffSqlRow, mapAdminStaffRowToDomain } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-mappers/admin-staff-directory.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminStaffAccountStatus,
  AdminStaffBankDetailsDomain,
  AdminStaffDirectoryDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';

/**
 * [Scope: TENANT_DB] admin-staff-directory-base.repository implementation.
 */
export abstract class AdminStaffDirectoryRepositoryBase {
  async listStaff(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    status?: string,
    roleLabel?: string,
  ): Promise<AdminStaffDirectoryDomain[]> {
    const params: unknown[] = [libraryId];
    let sql = `
      SELECT s.*, b.name AS branch_name
        FROM public.admin_staff s
        LEFT JOIN public.branches b ON b.id = s.branch_id AND b.deleted_at IS NULL
       WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL
    `;
    if (branchId) {
      params.push(branchId);
      sql += ` AND s.branch_id = $${params.length}::uuid`;
    }
    if (status) {
      params.push(status);
      sql += ` AND s.status = $${params.length}`;
    }
    if (roleLabel) {
      params.push(roleLabel);
      sql += ` AND LOWER(s.role_label) = LOWER($${params.length})`;
    }
    sql += ` ORDER BY s.created_at DESC`;

    const rows = (await manager.query(sql, params)) as AdminStaffSqlRow[];
    return rows.map(mapAdminStaffRowToDomain);
  }


  /**
   * @description Executes getById operation.
   * @returns Promise resolving to the operation result.
   */
  async getById(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<AdminStaffDirectoryDomain> {
    const rows = (await manager.query(
      `SELECT s.*, b.name AS branch_name
         FROM public.admin_staff s
         LEFT JOIN public.branches b ON b.id = s.branch_id AND b.deleted_at IS NULL
        WHERE s.library_id = $1::uuid AND s.id = $2::uuid AND ($3::uuid IS NULL OR s.branch_id = $3::uuid) AND s.deleted_at IS NULL`,
      [libraryId, id, branchId ?? null],
    )) as AdminStaffSqlRow[];
    if (rows.length === 0) throw new AdminStaffDirectoryNotFoundException();
    return mapAdminStaffRowToDomain(rows[0]!);
  }


  async createStaff(
    manager: EntityManager,
    input: {
      libraryId: string;
      branchId: string;
      masterUserId: string | null;
      branchManagerAssignmentId: string | null;
      staffCode: string | null;
      name: string;
      username: string;
      email: string;
      phone: string;
      roleLabel: string;
      status: AdminStaffAccountStatus;
      baseSalaryMinor: string;
      currency: string;
      bankDetails: AdminStaffBankDetailsDomain | null;
    },
  ): Promise<AdminStaffDirectoryDomain> {
    const branchCheck = (await manager.query(
      `SELECT id FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL`,
      [input.branchId, input.libraryId],
    )) as Array<{ id: string }>;
    if (branchCheck.length === 0) {
      throw new AdminStaffDirectoryValidationException('Referenced branchId does not exist for this gym');
    }

    const dup = (await manager.query(
      `SELECT id FROM public.admin_staff
        WHERE library_id = $1::uuid AND deleted_at IS NULL
          AND (LOWER(username) = LOWER($2) OR LOWER(email) = LOWER($3))`,
      [input.libraryId, input.username, input.email],
    )) as Array<{ id: string }>;
    if (dup.length > 0) {
      throw new AdminStaffDirectoryConflictException('Username or email already exists for this gym');
    }

    const rows = (await manager.query(
      `INSERT INTO public.admin_staff (
        library_id, branch_id, master_user_id, branch_manager_assignment_id,
        staff_code, name, username, email, phone, role_label, status,
        base_salary_minor, currency, bank_details
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4::uuid,
        $5, $6, $7, LOWER($8), $9, $10, $11,
        $12::bigint, $13, $14::jsonb
      ) RETURNING *`,
      [
        input.libraryId,
        input.branchId,
        input.masterUserId,
        input.branchManagerAssignmentId,
        input.staffCode,
        input.name,
        input.username,
        input.email,
        input.phone,
        input.roleLabel,
        input.status,
        input.baseSalaryMinor,
        input.currency,
        input.bankDetails ? JSON.stringify(input.bankDetails) : null,
      ],
    )) as AdminStaffSqlRow[];
    return mapAdminStaffRowToDomain(rows[0]!);
  }
}
