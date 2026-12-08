// RESPONSIBILITY: Parameterized SQL repository for admin_staff CRUD & branch verification.
import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type {
  AdminStaffAccountStatus,
  AdminStaffBankDetailsDomain,
  AdminStaffDirectoryDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';
import {
  AdminStaffDirectoryConflictException,
  AdminStaffDirectoryNotFoundException,
  AdminStaffDirectoryValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-exceptions/admin-staff-directory.exceptions.js';
import { type AdminStaffSqlRow, mapAdminStaffRowToDomain } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-mappers/admin-staff-directory.mapper.js';

@Injectable()
export class AdminStaffDirectoryRepository {
  async listStaff(
    manager: EntityManager,
    gymId: string,
    branchId?: string,
    status?: string,
    roleLabel?: string,
  ): Promise<AdminStaffDirectoryDomain[]> {
    const params: unknown[] = [gymId];
    let sql = `
      SELECT s.*, b.name AS branch_name
        FROM public.admin_staff s
        LEFT JOIN public.branches b ON b.id = s.branch_id AND b.deleted_at IS NULL
       WHERE s.gym_id = $1::uuid AND s.deleted_at IS NULL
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

  async getById(manager: EntityManager, gymId: string, id: string): Promise<AdminStaffDirectoryDomain> {
    const rows = (await manager.query(
      `SELECT s.*, b.name AS branch_name
         FROM public.admin_staff s
         LEFT JOIN public.branches b ON b.id = s.branch_id AND b.deleted_at IS NULL
        WHERE s.gym_id = $1::uuid AND s.id = $2::uuid AND s.deleted_at IS NULL`,
      [gymId, id],
    )) as AdminStaffSqlRow[];
    if (rows.length === 0) throw new AdminStaffDirectoryNotFoundException();
    return mapAdminStaffRowToDomain(rows[0]!);
  }

  async createStaff(
    manager: EntityManager,
    input: {
      gymId: string;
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
      `SELECT id FROM public.branches WHERE id = $1::uuid AND gym_id = $2::uuid AND deleted_at IS NULL`,
      [input.branchId, input.gymId],
    )) as Array<{ id: string }>;
    if (branchCheck.length === 0) {
      throw new AdminStaffDirectoryValidationException('Referenced branchId does not exist for this gym');
    }

    const dup = (await manager.query(
      `SELECT id FROM public.admin_staff
        WHERE gym_id = $1::uuid AND deleted_at IS NULL
          AND (LOWER(username) = LOWER($2) OR LOWER(email) = LOWER($3))`,
      [input.gymId, input.username, input.email],
    )) as Array<{ id: string }>;
    if (dup.length > 0) {
      throw new AdminStaffDirectoryConflictException('Username or email already exists for this gym');
    }

    const rows = (await manager.query(
      `INSERT INTO public.admin_staff (
        gym_id, branch_id, master_user_id, branch_manager_assignment_id,
        staff_code, name, username, email, phone, role_label, status,
        base_salary_minor, currency, bank_details
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4::uuid,
        $5, $6, $7, LOWER($8), $9, $10, $11,
        $12::bigint, $13, $14::jsonb
      ) RETURNING *`,
      [
        input.gymId,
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

  async updateStaff(
    manager: EntityManager,
    gymId: string,
    id: string,
    patch: {
      branchId?: string;
      name?: string;
      phone?: string;
      roleLabel?: string;
      status?: AdminStaffAccountStatus;
      baseSalaryMinor?: string;
      bankDetails?: AdminStaffBankDetailsDomain;
    },
  ): Promise<AdminStaffDirectoryDomain> {
    if (patch.branchId) {
      const branchCheck = (await manager.query(
        `SELECT id FROM public.branches WHERE id = $1::uuid AND gym_id = $2::uuid AND deleted_at IS NULL`,
        [patch.branchId, gymId],
      )) as Array<{ id: string }>;
      if (branchCheck.length === 0) {
        throw new AdminStaffDirectoryValidationException('Referenced branchId does not exist for this gym');
      }
    }

    const sets: string[] = ['updated_at = NOW()', 'revision = revision + 1'];
    const params: unknown[] = [gymId, id];

    if (patch.branchId !== undefined) {
      params.push(patch.branchId);
      sets.push(`branch_id = $${params.length}::uuid`);
    }
    if (patch.name !== undefined) {
      params.push(patch.name);
      sets.push(`name = $${params.length}`);
    }
    if (patch.phone !== undefined) {
      params.push(patch.phone);
      sets.push(`phone = $${params.length}`);
    }
    if (patch.roleLabel !== undefined) {
      params.push(patch.roleLabel);
      sets.push(`role_label = $${params.length}`);
    }
    if (patch.status !== undefined) {
      params.push(patch.status);
      sets.push(`status = $${params.length}`);
    }
    if (patch.baseSalaryMinor !== undefined) {
      params.push(patch.baseSalaryMinor);
      sets.push(`base_salary_minor = $${params.length}::bigint`);
    }
    if (patch.bankDetails !== undefined) {
      params.push(JSON.stringify(patch.bankDetails));
      sets.push(`bank_details = $${params.length}::jsonb`);
    }

    const rows = (await manager.query(
      `UPDATE public.admin_staff SET ${sets.join(', ')} WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL RETURNING *`,
      params,
    )) as AdminStaffSqlRow[];
    if (rows.length === 0) throw new AdminStaffDirectoryNotFoundException();
    return mapAdminStaffRowToDomain(rows[0]!);
  }

  async softDeleteStaff(manager: EntityManager, gymId: string, id: string): Promise<{ id: string }> {
    const rows = (await manager.query(
      `UPDATE public.admin_staff SET deleted_at = NOW(), status = 'DEACTIVATED', updated_at = NOW()
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL RETURNING id`,
      [gymId, id],
    )) as Array<{ id: string }>;
    if (rows.length === 0) throw new AdminStaffDirectoryNotFoundException();
    return { id: rows[0]!.id };
  }
}
