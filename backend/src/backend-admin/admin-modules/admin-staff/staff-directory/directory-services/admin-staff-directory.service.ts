// RESPONSIBILITY: Service orchestrating staff directory CRUD & validation.
// FLOW: AdminStaffDirectoryCommandController | AdminStaffDirectoryQueryController -> AdminStaffDirectoryService -> DataSource | AdminStaffDirectoryRepository

import { randomBytes, randomUUID, scryptSync } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  AdminStaffDirectoryCreateDto,
  AdminStaffDirectoryUpdateDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-dto/admin-staff-directory.dto.js';
import {
  AdminStaffDirectoryDatabaseUnavailableException,
  AdminStaffDirectoryTransactionFailedException,
  AdminStaffDirectoryValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-exceptions/admin-staff-directory.exceptions.js';
import { AdminStaffDirectoryRepository } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminStaffDirectoryDomain } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-staff-directory.service implementation.
 */
@Injectable()
export class AdminStaffDirectoryService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminStaffDirectoryRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminStaffDirectoryValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminStaffDirectoryDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listStaff(
    libraryId?: string,
    branchId?: string,
    status?: string,
    roleLabel?: string,
  ): Promise<ApiSuccess<AdminStaffDirectoryDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const items = await this.repository.listStaff(
        ds.manager,
        validLibraryId,
        validBranchId,
        status?.trim() || undefined,
        roleLabel?.trim() || undefined,
      );
      return { success: true, message: 'ADMIN.STAFF_LISTED', data: items, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffDirectoryTransactionFailedException();
    }
  }

  /**
   * @description Executes getStaffById operation.
   * @returns Promise resolving to the operation result.
   */
  async getStaffById(libraryId: string | undefined, id: string, branchId?: string): Promise<ApiSuccess<AdminStaffDirectoryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const item = await this.repository.getById(ds.manager, validLibraryId, validId, validBranchId);
      return { success: true, message: 'ADMIN.STAFF_RETRIEVED', data: item, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffDirectoryTransactionFailedException();
    }
  }

  /**
   * @description Executes createStaff operation.
   * @returns Promise resolving to the operation result.
   */
  async createStaff(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminStaffDirectoryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminStaffDirectoryValidationException('Invalid staff payload');
    }
    const dto = plainToInstance(AdminStaffDirectoryCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminStaffDirectoryValidationException('Validation failed');

    const name = dto.name.trim();
    const username = dto.username.trim();
    const phone = dto.phone.trim();
    if (!name || !username || !phone) {
      throw new AdminStaffDirectoryValidationException('name, username, and phone cannot be blank');
    }

    const ds = this.assertDb();
    try {
      const rawPassword = dto.password?.trim();
      const normalizedEmail = dto.email.trim().toLowerCase();
      const roleLabel = dto.roleLabel?.trim() || 'Manager';
      const status = dto.status ?? 'ACTIVE';

      const created = await ds.transaction(async (manager) => {
        let masterUserId = dto.masterUserId?.toLowerCase() ?? null;
        if (rawPassword) {
          const salt = randomBytes(16).toString('hex');
          const derived = scryptSync(rawPassword, salt, 64).toString('hex');
          const passwordHash = `${salt}:${derived}`;
          const userRows = (await manager.query(
            `INSERT INTO public.users (id, display_name, email, username, phone, status, revision, password_hash, is_temporary_password)
             VALUES ($1::uuid, $2, $3, $4, $5, $6, 0, $7, true)
             ON CONFLICT (email) DO UPDATE
             SET display_name = EXCLUDED.display_name,
                 username = EXCLUDED.username,
                 phone = COALESCE(EXCLUDED.phone, public.users.phone),
                 status = EXCLUDED.status,
                 password_hash = EXCLUDED.password_hash,
                 is_temporary_password = true,
                 revision = public.users.revision + 1,
                 updated_at = CURRENT_TIMESTAMP
             RETURNING id::text AS id`,
            [randomUUID(), name, normalizedEmail, username, phone, status, passwordHash],
          )) as Array<{ id: string }>;

          masterUserId = userRows[0]?.id ?? masterUserId;
          if (masterUserId) {
            let roleRows = (await manager.query(
              `SELECT id::text AS id FROM public.roles WHERE lower(name) = 'manager' AND deleted_at IS NULL LIMIT 1`,
            )) as Array<{ id: string }>;
            if (roleRows.length === 0) {
              roleRows = (await manager.query(
                `INSERT INTO public.roles (id, name, description, revision)
                 VALUES ($1::uuid, 'manager', 'System manager role', 0)
                 ON CONFLICT DO NOTHING
                 RETURNING id::text AS id`,
                [randomUUID()],
              )) as Array<{ id: string }>;
            }
            const roleId = roleRows[0]?.id;
            if (roleId) {
              const existingAssign = (await manager.query(
                `SELECT id::text AS id FROM public.role_user_assignments
                 WHERE user_id = $1::uuid AND role_id = $2::uuid AND deleted_at IS NULL
                 LIMIT 1`,
                [masterUserId, roleId],
              )) as Array<{ id: string }>;
              if (existingAssign.length === 0) {
                await manager.query(
                  `INSERT INTO public.role_user_assignments (id, user_id, role_id, library_id)
                   VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid)`,
                  [randomUUID(), masterUserId, roleId, validLibraryId],
                );
              }
            }
          }
        }

        return this.repository.createStaff(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          masterUserId,
          branchManagerAssignmentId: dto.branchManagerAssignmentId?.toLowerCase() ?? null,
          staffCode: dto.staffCode?.trim() ?? null,
          name,
          username,
          email: normalizedEmail,
          phone,
          roleLabel,
          status,
          baseSalaryMinor: dto.baseSalaryMinor ?? '0',
          currency: dto.currency ?? 'INR',
          bankDetails: dto.bankDetails ?? null,
        });
      });
      return { success: true, message: 'ADMIN.STAFF_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffDirectoryTransactionFailedException();
    }
  }

  /**
   * @description Executes updateStaff operation.
   * @returns Promise resolving to the operation result.
   */
  async updateStaff(libraryId: string | undefined, id: string, rawInput: unknown, branchId?: string): Promise<ApiSuccess<AdminStaffDirectoryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminStaffDirectoryValidationException('Invalid staff update payload');
    }
    const dto = plainToInstance(AdminStaffDirectoryUpdateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminStaffDirectoryValidationException('Validation failed');
    if (dto.name !== undefined && dto.name.trim().length === 0) {
      throw new AdminStaffDirectoryValidationException('name cannot be blank');
    }

    const ds = this.assertDb();
    try {
      const updated = await this.repository.updateStaff(
        ds.manager,
        validLibraryId,
        validId,
        {
          branchId: dto.branchId?.toLowerCase(),
          name: dto.name?.trim(),
          phone: dto.phone?.trim(),
          roleLabel: dto.roleLabel?.trim(),
          status: dto.status,
          baseSalaryMinor: dto.baseSalaryMinor,
          bankDetails: dto.bankDetails,
        },
        validBranchId,
      );
      return { success: true, message: 'ADMIN.STAFF_UPDATED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffDirectoryTransactionFailedException();
    }
  }

  async deleteStaff(libraryId: string | undefined, id: string, branchId?: string): Promise<ApiSuccess<{ id: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const deleted = await this.repository.softDeleteStaff(ds.manager, validLibraryId, validId, validBranchId);
      return { success: true, message: 'ADMIN.STAFF_DELETED', data: deleted, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffDirectoryTransactionFailedException();
    }
  }
}
