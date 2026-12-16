// RESPONSIBILITY: Service orchestrating seat CRUD & validation.
// FLOW: AdminSeatsManagementCommandController | AdminSeatsManagementQueryController -> AdminSeatsManagementService -> DataSource | AdminSeatsManagementReadRepository | AdminSeatsManagementWriteRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import {
  AdminSeatsCreateRequestDto,
  AdminSeatsUpdateRequestDto,
} from '@/backend-admin/admin-modules/admin-seats/seats-management/management-dto/admin-seats-management.dto.js';
import {
  AdminSeatsManagementConflictException,
  AdminSeatsManagementDatabaseUnavailableException,
  AdminSeatsManagementNotFoundException,
  AdminSeatsManagementTransactionFailedException,
  AdminSeatsManagementValidationException,
} from '@/backend-admin/admin-modules/admin-seats/seats-management/management-exceptions/admin-seats-management.exceptions.js';
import { AdminSeatsManagementReadRepository } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-repositories/admin-seats-management-read.repository.js';
import { AdminSeatsManagementWriteRepository } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-repositories/admin-seats-management-write.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminSeatsManagementDomain } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-domain/admin-seats-management.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-seats-management.service implementation.
 */
@Injectable()
export class AdminSeatsManagementService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminSeatsManagementReadRepository,
    private readonly writeRepository: AdminSeatsManagementWriteRepository,
  ) {}

  private assertUuid(value: string | undefined, field: string): string {
    const trimmed = value?.trim();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new AdminSeatsManagementValidationException(`Valid ${field} UUID is required`, {
        [field]: [`Valid ${field} UUID is required`],
      });
    }
    return trimmed.toLowerCase();
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminSeatsManagementDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  /**
   * @description Executes listSeats operation.
   * @returns Promise resolving to the operation result.
   */
  async listSeats(
    libraryId?: string,
    branchId?: string,
    status?: string,
    page?: number,
    limit?: number,
    search?: string,
  ): Promise<ApiSuccess<AdminSeatsManagementDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page: safePage, limit: safeLimit } = parseNumberedPage({
      ...(page !== undefined ? { page } : {}),
      limit: limit ?? 50,
    });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.readRepository.listByLibraryId(
        ds.manager,
        validLibraryId,
        validBranchId,
        status?.trim() || undefined,
        safePage,
        safeLimit,
        search?.trim() || undefined,
      );
      return {
        success: true,
        message: 'ADMIN.SEATS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSeatsManagementTransactionFailedException();
    }
  }

  /**
   * @description Executes createSeat operation.
   * @returns Promise resolving to the operation result.
   */
  async createSeat(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminSeatsManagementDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminSeatsManagementValidationException('Invalid seat payload');
    }
    const dto = plainToInstance(AdminSeatsCreateRequestDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminSeatsManagementValidationException('Validation failed', fieldErrors);
    }
    if (dto.seatCode.trim().length === 0) {
      throw new AdminSeatsManagementValidationException('Seat code must not be blank');
    }

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const branchOk = await this.readRepository.branchExists(manager, validLibraryId, dto.branchId.toLowerCase());
        if (!branchOk) throw new AdminSeatsManagementNotFoundException();
        const created = await this.writeRepository.createSeat(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          seatCode: dto.seatCode.trim().toUpperCase(),
          zoneLabel: (dto.zoneLabel ?? dto.floorLabel)?.trim() ?? null,
          shiftId: dto.shiftId?.toLowerCase() ?? null,
          status: dto.status ?? 'FREE',
          maintenanceNote: dto.maintenanceNote?.trim() ?? null,
        });
        return { success: true, message: 'ADMIN.SEAT_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      if ((err as { code?: string })?.code === '23505') throw new AdminSeatsManagementConflictException();
      throw new AdminSeatsManagementTransactionFailedException();
    }
  }

  async updateSeat(
    libraryId: string | undefined,
    seatId: string,
    rawInput: unknown,
    branchId?: string,
  ): Promise<ApiSuccess<AdminSeatsManagementDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validSeatId = this.assertUuid(seatId, 'seatId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminSeatsManagementValidationException('Invalid seat update payload');
    }
    const dto = plainToInstance(AdminSeatsUpdateRequestDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminSeatsManagementValidationException('Validation failed', fieldErrors);
    }

    const ds = this.assertDb();
    try {
      const updated = await this.writeRepository.updateSeat(
        ds.manager,
        validLibraryId,
        validSeatId,
        {
          seatCode: dto.seatCode?.trim().toUpperCase(),
          zoneLabel: (dto.zoneLabel ?? dto.floorLabel)?.trim(),
          shiftId: dto.shiftId?.toLowerCase(),
          status: dto.status,
          maintenanceNote: dto.maintenanceNote?.trim(),
          lastMaintenanceDate: dto.lastMaintenanceDate,
        },
        validBranchId,
      );
      if (!updated) throw new AdminSeatsManagementNotFoundException();
      return { success: true, message: 'ADMIN.SEAT_UPDATED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      if ((err as { code?: string })?.code === '23505') throw new AdminSeatsManagementConflictException();
      throw new AdminSeatsManagementTransactionFailedException();
    }
  }

  async deleteSeat(libraryId: string | undefined, seatId: string, branchId?: string): Promise<ApiSuccess<{ deleted: boolean }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validSeatId = this.assertUuid(seatId, 'seatId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const occupied = await this.readRepository.hasActiveOccupant(ds.manager, validLibraryId, validSeatId);
      if (occupied) {
        throw new AdminSeatsManagementValidationException('Unassign active student before deleting seat');
      }
      const deleted = await this.writeRepository.softDeleteSeat(ds.manager, validLibraryId, validSeatId, validBranchId);
      if (!deleted) throw new AdminSeatsManagementNotFoundException();
      return { success: true, message: 'ADMIN.SEAT_DELETED', data: { deleted: true }, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSeatsManagementTransactionFailedException();
    }
  }
}
