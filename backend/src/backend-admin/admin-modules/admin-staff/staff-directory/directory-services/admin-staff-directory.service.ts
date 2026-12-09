// RESPONSIBILITY: Service orchestrating staff directory CRUD & validation.
// FLOW: Controller -> Service -> Repository
import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminStaffDirectoryDomain } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';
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
    gymId?: string,
    branchId?: string,
    status?: string,
    roleLabel?: string,
  ): Promise<ApiSuccess<AdminStaffDirectoryDomain[]>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const items = await this.repository.listStaff(
        ds.manager,
        validGymId,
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

  async getStaffById(gymId: string | undefined, id: string, branchId?: string): Promise<ApiSuccess<AdminStaffDirectoryDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const item = await this.repository.getById(ds.manager, validGymId, validId, validBranchId);
      return { success: true, message: 'ADMIN.STAFF_RETRIEVED', data: item, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffDirectoryTransactionFailedException();
    }
  }

  async createStaff(gymId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminStaffDirectoryDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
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
      const created = await this.repository.createStaff(ds.manager, {
        gymId: validGymId,
        branchId: dto.branchId.toLowerCase(),
        masterUserId: dto.masterUserId?.toLowerCase() ?? null,
        branchManagerAssignmentId: dto.branchManagerAssignmentId?.toLowerCase() ?? null,
        staffCode: dto.staffCode?.trim() ?? null,
        name,
        username,
        email: dto.email.trim().toLowerCase(),
        phone,
        roleLabel: dto.roleLabel?.trim() || 'Manager',
        status: dto.status ?? 'ACTIVE',
        baseSalaryMinor: dto.baseSalaryMinor ?? '0',
        currency: dto.currency ?? 'INR',
        bankDetails: dto.bankDetails ?? null,
      });
      return { success: true, message: 'ADMIN.STAFF_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffDirectoryTransactionFailedException();
    }
  }

  async updateStaff(gymId: string | undefined, id: string, rawInput: unknown, branchId?: string): Promise<ApiSuccess<AdminStaffDirectoryDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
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
        validGymId,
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

  async deleteStaff(gymId: string | undefined, id: string, branchId?: string): Promise<ApiSuccess<{ id: string }>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const deleted = await this.repository.softDeleteStaff(ds.manager, validGymId, validId, validBranchId);
      return { success: true, message: 'ADMIN.STAFF_DELETED', data: deleted, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffDirectoryTransactionFailedException();
    }
  }
}
