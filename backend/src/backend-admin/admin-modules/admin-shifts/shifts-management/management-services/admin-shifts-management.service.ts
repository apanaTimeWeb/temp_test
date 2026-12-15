// RESPONSIBILITY: Service orchestrating branch shift CRUD & validation.
// FLOW: AdminShiftsManagementCommandController | AdminShiftsManagementQueryController -> AdminShiftsManagementService -> DataSource | AdminShiftsManagementReadRepository | AdminShiftsManagementWriteRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  AdminShiftsCreateRequestDto,
  AdminShiftsManagementListQueryDto,
  AdminShiftsUpdateRequestDto,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-dto/admin-shifts-management.dto.js';
import {
  AdminShiftsManagementConflictException,
  AdminShiftsManagementDatabaseUnavailableException,
  AdminShiftsManagementNotFoundException,
  AdminShiftsManagementTransactionFailedException,
  AdminShiftsManagementValidationException,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-exceptions/admin-shifts-management.exceptions.js';
import { AdminShiftsManagementReadRepository } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-repositories/admin-shifts-management-read.repository.js';
import { AdminShiftsManagementWriteRepository } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-repositories/admin-shifts-management-write.repository.js';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminShiftsManagementDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-domain/admin-shifts-management.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-shifts-management.service implementation.
 */
@Injectable()
export class AdminShiftsManagementService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminShiftsManagementReadRepository,
    private readonly writeRepository: AdminShiftsManagementWriteRepository,
  ) {}

  private assertUuid(value: string | undefined, field: string): string {
    const trimmed = value?.trim();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new AdminShiftsManagementValidationException(`Valid ${field} UUID is required`, {
        [field]: [`Valid ${field} UUID is required`],
      });
    }
    return trimmed.toLowerCase();
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminShiftsManagementDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  /**
   * @description Executes listShifts operation with bounded pagination.
   * @returns Promise resolving to the paginated shifts.
   */
  async listShifts(
    libraryId?: string,
    branchId?: string,
    query?: AdminShiftsManagementListQueryDto,
  ): Promise<ApiSuccess<AdminShiftsManagementDomain[]>> {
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
      throw new AdminShiftsManagementValidationException('Invalid pagination parameters');
    }

    const ds = this.assertDb();
    try {
      const { items, total } = await this.readRepository.listByLibraryId(ds.manager, validLibraryId, validBranchId, limit, offset);
      return {
        success: true,
        message: 'ADMIN.SHIFTS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminShiftsManagementTransactionFailedException();
    }
  }

  private normalizeOptionalUuid(value?: string): string | undefined {
    const trimmed = value?.trim();
    return trimmed && UUID_RE.test(trimmed) ? trimmed.toLowerCase() : undefined;
  }

  /**
   * @description Executes createShift operation.
   * @returns Promise resolving to the operation result.
   */
  async createShift(
    libraryId: string | undefined,
    rawInput: unknown,
    actorId?: string,
  ): Promise<ApiSuccess<AdminShiftsManagementDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.normalizeOptionalUuid(actorId);
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminShiftsManagementValidationException('Invalid shift payload');
    }
    const dto = plainToInstance(AdminShiftsCreateRequestDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminShiftsManagementValidationException('Validation failed', fieldErrors);
    }
    if (dto.name.trim().length === 0) {
      throw new AdminShiftsManagementValidationException('Shift name must not be blank');
    }

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const branchOk = await this.readRepository.branchExists(manager, validLibraryId, dto.branchId.toLowerCase());
        if (!branchOk) throw new AdminShiftsManagementNotFoundException();
        const created = await this.writeRepository.createShift(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          name: dto.name.trim(),
          startTime: dto.startTime,
          endTime: dto.endTime,
          monthlyFeeMinor: dto.monthlyFeeMinor,
          currency: dto.currency ?? 'INR',
          capacity: dto.capacity ?? 60,
          ...(validActorId ? { actorId: validActorId } : {}),
        });
        return { success: true, message: 'ADMIN.SHIFT_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      if ((err as { code?: string })?.code === '23505') throw new AdminShiftsManagementConflictException();
      throw new AdminShiftsManagementTransactionFailedException();
    }
  }

  async updateShift(
    libraryId: string | undefined,
    shiftId: string,
    rawInput: unknown,
    branchId?: string,
    actorId?: string,
  ): Promise<ApiSuccess<AdminShiftsManagementDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validShiftId = this.assertUuid(shiftId, 'shiftId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validActorId = this.normalizeOptionalUuid(actorId);
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminShiftsManagementValidationException('Invalid shift update payload');
    }
    const dto = plainToInstance(AdminShiftsUpdateRequestDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminShiftsManagementValidationException('Validation failed', fieldErrors);
    }
    if (dto.name !== undefined && dto.name.trim().length === 0) {
      throw new AdminShiftsManagementValidationException('Shift name must not be blank');
    }

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const updated = await this.writeRepository.updateShift(
          manager,
          validLibraryId,
          validShiftId,
          {
            name: dto.name?.trim(),
            startTime: dto.startTime,
            endTime: dto.endTime,
            monthlyFeeMinor: dto.monthlyFeeMinor,
            capacity: dto.capacity,
            status: dto.status,
          },
          validBranchId,
          validActorId,
        );
        if (!updated) throw new AdminShiftsManagementNotFoundException();
        return { success: true, message: 'ADMIN.SHIFT_UPDATED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      if ((err as { code?: string })?.code === '23505') throw new AdminShiftsManagementConflictException();
      throw new AdminShiftsManagementTransactionFailedException();
    }
  }

  async deleteShift(
    libraryId: string | undefined,
    shiftId: string,
    branchId?: string,
    actorId?: string,
  ): Promise<ApiSuccess<{ deleted: boolean }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validShiftId = this.assertUuid(shiftId, 'shiftId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validActorId = this.normalizeOptionalUuid(actorId);
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const hasMembers = await this.readRepository.hasActiveMembers(manager, validLibraryId, validShiftId);
        if (hasMembers) {
          throw new AdminShiftsManagementConflictException();
        }
        const deleted = await this.writeRepository.softDeleteShift(manager, validLibraryId, validShiftId, validBranchId, validActorId);
        if (!deleted) throw new AdminShiftsManagementNotFoundException();
        return { success: true, message: 'ADMIN.SHIFT_DELETED', data: { deleted: true }, requestId: randomUUID(), statusCode: HttpStatus.OK };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminShiftsManagementTransactionFailedException();
    }
  }
}
