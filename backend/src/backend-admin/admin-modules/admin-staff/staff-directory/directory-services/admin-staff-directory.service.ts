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
  AdminStaffDirectoryAuditQueryDto,
  AdminStaffDirectoryListQueryDto,
  AdminStaffDirectoryResetPasswordDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-dto/admin-staff-directory-extra.dto.js';
import {
  AdminStaffDirectoryDatabaseUnavailableException,
  AdminStaffDirectoryTransactionFailedException,
  AdminStaffDirectoryValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-exceptions/admin-staff-directory.exceptions.js';
import { AdminStaffDirectoryRepository } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory.repository.js';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminStaffActivityDomain,
  AdminStaffDirectoryDomain,
  AdminStaffLoginHistoryDomain,
  AdminStaffSessionDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';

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

  private normalizeActorId(actorId?: string): string | null {
    const trimmed = actorId?.trim().toLowerCase();
    return trimmed && UUID_RE.test(trimmed) ? trimmed : null;
  }

  async listStaff(
    libraryId?: string,
    branchId?: string,
    status?: string,
    roleLabel?: string,
    query?: AdminStaffDirectoryListQueryDto,
  ): Promise<ApiSuccess<AdminStaffDirectoryDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;

    let page = 1;
    let limit = 100;
    let offset = 0;
    try {
      ({ page, limit, offset } = parseNumberedPage({
        ...(query?.page !== undefined ? { page: query.page } : {}),
        ...(query?.limit !== undefined ? { limit: query.limit } : {}),
      }));
    } catch {
      throw new AdminStaffDirectoryValidationException('Invalid pagination parameters');
    }

    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listStaff(
        ds.manager,
        validLibraryId,
        validBranchId,
        status?.trim() || undefined,
        roleLabel?.trim() || undefined,
        limit,
        offset,
      );
      return {
        success: true,
        message: 'ADMIN.STAFF_LISTED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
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
  async createStaff(libraryId: string | undefined, rawInput: unknown, actorId?: string): Promise<ApiSuccess<AdminStaffDirectoryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.normalizeActorId(actorId);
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
          masterUserId = await this.repository.provisionMasterUser(manager, {
            libraryId: validLibraryId,
            name,
            email: normalizedEmail,
            username,
            phone,
            status,
            passwordHash,
          });
        }

        const staff = await this.repository.createStaff(manager, {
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
        await this.repository.insertAuditLog?.(manager, {
          libraryId: validLibraryId,
          actorId: validActorId,
          operation: 'STAFF_CREATED',
          resourceType: 'STAFF',
          resourceId: staff.id,
          reason: `Created staff profile ${staff.name} (${staff.roleLabel})`,
        });
        return staff;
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
  async updateStaff(
    libraryId: string | undefined,
    id: string,
    rawInput: unknown,
    branchId?: string,
    actorId?: string,
  ): Promise<ApiSuccess<AdminStaffDirectoryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validActorId = this.normalizeActorId(actorId);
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
      const updated = await ds.transaction(async (manager) => {
        const result = await this.repository.updateStaff(
          manager,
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
        await this.repository.insertAuditLog?.(manager, {
          libraryId: validLibraryId,
          actorId: validActorId,
          operation: dto.status ? 'STAFF_STATUS_UPDATED' : 'STAFF_UPDATED',
          resourceType: 'STAFF',
          resourceId: result.id,
          reason: `Updated staff profile ${result.name} (status=${result.status})`,
        });
        return result;
      });
      return { success: true, message: 'ADMIN.STAFF_UPDATED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffDirectoryTransactionFailedException();
    }
  }

  async deleteStaff(libraryId: string | undefined, id: string, branchId?: string, actorId?: string): Promise<ApiSuccess<{ id: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validActorId = this.normalizeActorId(actorId);
    const ds = this.assertDb();
    try {
      const deleted = await ds.transaction(async (manager) => {
        const result = await this.repository.softDeleteStaff(manager, validLibraryId, validId, validBranchId);
        await this.repository.insertAuditLog?.(manager, {
          libraryId: validLibraryId,
          actorId: validActorId,
          operation: 'STAFF_DELETED',
          resourceType: 'STAFF',
          resourceId: result.id,
          reason: `Deactivated and soft-deleted staff profile ${result.id}`,
        });
        return result;
      });
      return { success: true, message: 'ADMIN.STAFF_DELETED', data: deleted, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffDirectoryTransactionFailedException();
    }
  }

  async resetPassword(
    libraryId: string | undefined,
    id: string,
    rawInput: unknown,
    branchId?: string,
    actorId?: string,
  ): Promise<
    ApiSuccess<{
      staffId: string;
      name: string;
      username: string;
      email: string;
      temporaryPassword: string;
      mustChangePassword: boolean;
    }>
  > {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validActorId = this.normalizeActorId(actorId);

    const inputObj = rawInput && typeof rawInput === 'object' ? rawInput : {};
    const dto = plainToInstance(AdminStaffDirectoryResetPasswordDto, inputObj);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminStaffDirectoryValidationException('Validation failed');

    const mode = dto.mode ?? (dto.password && dto.password.trim().length > 0 ? 'manual' : 'auto');
    const plainPassword =
      mode === 'manual'
        ? (dto.password?.trim() ?? '')
        : `Mgr@${randomBytes(4).toString('hex').toUpperCase()}#${(randomBytes(1).readUInt8(0) % 90) + 10}`;

    if (plainPassword.length < 8 || plainPassword.length > 128) {
      throw new AdminStaffDirectoryValidationException('Password must be between 8 and 128 characters');
    }

    const requirePasswordChange = dto.requirePasswordChange ?? true;
    const salt = randomBytes(16).toString('hex');
    const derived = scryptSync(plainPassword, salt, 64).toString('hex');
    const passwordHash = `${salt}:${derived}`;

    const ds = this.assertDb();
    try {
      const resetResult = await ds.transaction(async (manager) => {
        const res = await this.repository.resetStaffPassword(manager, {
          libraryId: validLibraryId,
          id: validId,
          branchId: validBranchId,
          passwordHash,
          requirePasswordChange,
        });
        await this.repository.insertAuditLog?.(manager, {
          libraryId: validLibraryId,
          actorId: validActorId,
          operation: 'STAFF_PASSWORD_RESET',
          resourceType: 'STAFF',
          resourceId: res.staffId,
          reason: `Issued ${mode} password reset for staff ${res.name} (requireChange=${String(requirePasswordChange)})`,
        });
        return res;
      });
      return {
        success: true,
        message: 'ADMIN.STAFF_PASSWORD_RESET',
        data: {
          staffId: resetResult.staffId,
          name: resetResult.name,
          username: resetResult.username,
          email: resetResult.email,
          temporaryPassword: plainPassword,
          mustChangePassword: requirePasswordChange,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffDirectoryTransactionFailedException();
    }
  }

  private async runAuditList<T>(
    libraryId: string | undefined,
    branchId: string | undefined,
    query: AdminStaffDirectoryAuditQueryDto | undefined,
    message: string,
    fetcher: (lib: string, branch: string | undefined, staff: string | undefined, limit: number, offset: number) => Promise<{ items: T[]; total: number }>,
  ): Promise<ApiSuccess<T[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validStaffId = query?.staffId?.trim() ? this.assertUuid(query.staffId, 'staffId') : undefined;
    let page = 1;
    let limit = 50;
    let offset = 0;
    try {
      ({ page, limit, offset } = parseNumberedPage({
        ...(query?.page !== undefined ? { page: query.page } : {}),
        ...(query?.limit !== undefined ? { limit: query.limit } : {}),
      }));
    } catch {
      throw new AdminStaffDirectoryValidationException('Invalid pagination parameters');
    }
    this.assertDb();
    try {
      const { items, total } = await fetcher(validLibraryId, validBranchId, validStaffId, limit, offset);
      return { success: true, message, data: items, meta: buildPaginationMeta(total, page, limit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffDirectoryTransactionFailedException();
    }
  }

  listSessions(libraryId?: string, branchId?: string, query?: AdminStaffDirectoryAuditQueryDto): Promise<ApiSuccess<AdminStaffSessionDomain[]>> {
    return this.runAuditList(libraryId, branchId, query, 'ADMIN.STAFF_SESSIONS_LISTED', (lib, br, stf, limit, offset) =>
      this.repository.listSessions(this.assertDb().manager, lib, br, stf, limit, offset),
    );
  }

  async revokeSession(
    libraryId: string | undefined,
    sessionId: string,
    branchId?: string,
    actorId?: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validSessionId = this.assertUuid(sessionId, 'sessionId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validActorId = this.normalizeActorId(actorId);
    const ds = this.assertDb();
    try {
      const revoked = await ds.transaction(async (manager) => {
        const result = await this.repository.revokeSession(manager, validLibraryId, validSessionId, validBranchId);
        await this.repository.insertAuditLog?.(manager, {
          libraryId: validLibraryId,
          actorId: validActorId,
          operation: 'STAFF_SESSION_REVOKED',
          resourceType: 'STAFF_SESSION',
          resourceId: result.id,
          reason: `Revoked active staff session ${result.id}`,
        });
        return result;
      });
      return { success: true, message: 'ADMIN.STAFF_SESSION_REVOKED', data: revoked, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffDirectoryTransactionFailedException();
    }
  }

  listLoginHistory(libraryId?: string, branchId?: string, query?: AdminStaffDirectoryAuditQueryDto): Promise<ApiSuccess<AdminStaffLoginHistoryDomain[]>> {
    return this.runAuditList(libraryId, branchId, query, 'ADMIN.STAFF_LOGIN_HISTORY_LISTED', (lib, br, stf, limit, offset) =>
      this.repository.listLoginHistory(this.assertDb().manager, lib, br, stf, limit, offset),
    );
  }

  listActivity(libraryId?: string, branchId?: string, query?: AdminStaffDirectoryAuditQueryDto): Promise<ApiSuccess<AdminStaffActivityDomain[]>> {
    return this.runAuditList(libraryId, branchId, query, 'ADMIN.STAFF_ACTIVITY_LISTED', (lib, br, stf, limit, offset) =>
      this.repository.listActivity(this.assertDb().manager, lib, br, stf, limit, offset),
    );
  }
}
